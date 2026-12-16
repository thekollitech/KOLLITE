import crypto from "node:crypto";
import OpenAI from "openai";
import type { TenantContext, UsageRecord } from "../contracts/execution.ts";
import {
  RateLimitError,
  checkAndConsumeRateLimit,
  reconcileBudgetDelta,
  reserveBudgetOrThrow,
  resetDevRateLimits
} from "./rate-limiter.ts";
import { redactSecrets } from "../policy/policy-engine.ts";
import { mutateStore, newId, readStore } from "../runtime/store.ts";
import {
  MODEL_PRICING_TABLE,
  OPENAI_ALLOWED_MODELS,
  PRICING_VERSION,
  calculateModelCostUsd,
  getModelPricing,
  type AllowedOpenAIModel
} from "./pricing.ts";

export type ModelTaskType =
  | "classification"
  | "summarization"
  | "planning"
  | "research"
  | "computer_perception"
  | "speech";

export type ModelProvider = "openai" | "anthropic" | "google" | "local_deterministic";

export interface ModelCapability {
  provider: ModelProvider;
  modelId: string;
  supportsLiveVideo: boolean;
  supportsAudioStream: boolean;
  supportsTools: boolean;
  costPer1kInputUsd: number;
  costPer1kOutputUsd: number;
}

export const MODEL_CATALOG: ModelCapability[] = MODEL_PRICING_TABLE.map((p) => ({
  provider: p.provider,
  modelId: p.modelId,
  supportsLiveVideo: p.supportsLiveVideo,
  supportsAudioStream: p.supportsAudioStream,
  supportsTools: p.supportsTools,
  costPer1kInputUsd: p.inputPer1MTokensUsd / 1000,
  costPer1kOutputUsd: p.outputPer1MTokensUsd / 1000
}));

export interface ChatMessageInput {
  role: "user" | "assistant";
  content: string;
}

export interface GatewayRequest {
  tenant: TenantContext;
  agentId?: string;
  taskId?: string;
  executionId?: string;
  taskType: ModelTaskType;
  prompt: string;
  messages?: ChatMessageInput[];
  systemPrompt?: string;
  requestedModel?: string;
  responseFormat?: "text" | "json";
  requireLiveProvider?: boolean;
  maxOutputTokens?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  idempotencyKey?: string;
  preferredProvider?: ModelProvider;
  byokApiKey?: string;
  storePath?: string;
}

export interface GatewayResponse {
  provider: ModelProvider;
  modelId: string;
  responseId?: string;
  mode: "live_api" | "deterministic_fallback";
  fallbackWarning?: string;
  text: string;
  promptTokens: number;
  completionTokens: number;
  cachedInputTokens?: number;
  latencyMs: number;
  estimatedCostUsd: number;
  supportsLiveVideo: boolean;
  supportsAudioStream: boolean;
}

export class ProviderGatewayError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly retryable: boolean;
  readonly retryAfterSeconds?: number;

  constructor(
    message: string,
    opts: { statusCode: number; code: string; retryable?: boolean; retryAfterSeconds?: number }
  ) {
    super(message);
    this.name = "ProviderGatewayError";
    this.statusCode = opts.statusCode;
    this.code = opts.code;
    this.retryable = opts.retryable ?? false;
    this.retryAfterSeconds = opts.retryAfterSeconds;
  }
}

export interface OpenAIClientLike {
  responses: {
    create: (
      params: {
        model: string;
        instructions?: string;
        input: string | Array<{ role: "user" | "assistant"; content: string }>;
        max_output_tokens?: number;
        text?: { format: { type: "json_object" | "text" } };
      },
      options?: { signal?: AbortSignal; timeout?: number }
    ) => Promise<{
      id: string;
      model: string;
      output_text?: string;
      usage?: {
        input_tokens?: number;
        output_tokens?: number;
        input_tokens_details?: { cached_tokens?: number };
      };
    }>;
  };
}

let testClientFactory: ((apiKey: string) => OpenAIClientLike) | null = null;

export function setOpenAIClientFactoryForTest(
  factory: ((apiKey: string) => OpenAIClientLike) | null
): void {
  testClientFactory = factory;
}

// In-memory duplicate-request guard (rate limits & budgets are Redis-backed)
const inFlightRequests = new Map<string, Promise<GatewayResponse>>();

export function resetGatewayGuardsForTest(): void {
  resetDevRateLimits();
  inFlightRequests.clear();
}

export function getOpenAIServerConfig() {
  const enabled = process.env.OPENAI_ENABLED === "true";
  const envDefault = process.env.OPENAI_DEFAULT_MODEL;
  const defaultModel: AllowedOpenAIModel = OPENAI_ALLOWED_MODELS.includes(
    envDefault as AllowedOpenAIModel
  )
    ? (envDefault as AllowedOpenAIModel)
    : "gpt-4.1-mini";

  const maxOutputTokensCap = Math.min(
    8192,
    Math.max(128, Number(process.env.OPENAI_MAX_OUTPUT_TOKENS ?? 1024))
  );
  const timeoutMs = Math.max(2000, Number(process.env.OPENAI_TIMEOUT_MS ?? 25000));
  const maxRetries = Math.min(3, Math.max(0, Number(process.env.OPENAI_MAX_RETRIES ?? 1)));
  const maxReqPerMinute = Math.max(1, Number(process.env.OPENAI_MAX_REQUESTS_PER_MINUTE ?? 30));
  const dailyWorkspaceBudgetUsd = Math.max(
    0.05,
    Number(process.env.OPENAI_DAILY_WORKSPACE_BUDGET_USD ?? 5.0)
  );
  const maxTaskBudgetUsd = Math.max(0.01, Number(process.env.OPENAI_MAX_TASK_BUDGET_USD ?? 0.5));

  return {
    enabled,
    hasApiKey: Boolean(process.env.OPENAI_API_KEY?.trim()),
    defaultModel,
    allowedModels: OPENAI_ALLOWED_MODELS,
    maxOutputTokensCap,
    timeoutMs,
    maxRetries,
    maxReqPerMinute,
    dailyWorkspaceBudgetUsd,
    maxTaskBudgetUsd
  };
}

export function resolveAllowedOpenAIModel(requestedModel?: string): AllowedOpenAIModel {
  const cfg = getOpenAIServerConfig();
  if (!requestedModel) return cfg.defaultModel;
  if (OPENAI_ALLOWED_MODELS.includes(requestedModel as AllowedOpenAIModel)) {
    return requestedModel as AllowedOpenAIModel;
  }
  throw new ProviderGatewayError(
    `Model '${requestedModel}' is not in the server allowlist (${OPENAI_ALLOWED_MODELS.join(", ")}).`,
    { statusCode: 400, code: "invalid_model_not_allowlisted" }
  );
}

export function selectModelForTask(
  taskType: ModelTaskType,
  preferredProvider?: ModelProvider,
  requestedModel?: string
): ModelCapability {
  const candidates = preferredProvider
    ? MODEL_CATALOG.filter((m) => m.provider === preferredProvider)
    : MODEL_CATALOG;

  if (taskType === "computer_perception" || taskType === "speech") {
    const rt = candidates.find((m) => m.supportsLiveVideo || m.supportsAudioStream);
    if (rt && !requestedModel) return rt;
  }

  if (!preferredProvider || preferredProvider === "openai") {
    const modelId = requestedModel
      ? resolveAllowedOpenAIModel(requestedModel)
      : getOpenAIServerConfig().defaultModel;
    const found = MODEL_CATALOG.find((m) => m.modelId === modelId);
    if (found) return found;
  }

  return candidates[0] ?? MODEL_CATALOG[MODEL_CATALOG.length - 1]!;
}

async function enforceRateAndBudgetLimits(req: GatewayRequest): Promise<number> {
  const cfg = getOpenAIServerConfig();
  const estimatedReserveUsd = 0.002;
  try {
    await checkAndConsumeRateLimit({
      userId: req.tenant.userId,
      workspaceId: req.tenant.workspaceId,
      maxUserPerMin: cfg.maxReqPerMinute,
      maxWorkspacePerMin: cfg.maxReqPerMinute * 2
    });
    await reserveBudgetOrThrow({
      workspaceId: req.tenant.workspaceId,
      taskId: req.taskId,
      estimatedReserveUsd,
      dailyWorkspaceBudgetUsd: cfg.dailyWorkspaceBudgetUsd,
      maxTaskBudgetUsd: cfg.maxTaskBudgetUsd
    });
    return estimatedReserveUsd;
  } catch (err) {
    if (err instanceof RateLimitError) {
      throw new ProviderGatewayError(err.message, {
        statusCode: err.statusCode,
        code: err.code,
        retryable: err.retryable,
        retryAfterSeconds: err.retryAfterSeconds
      });
    }
    throw err;
  }
}

function buildDedupKey(req: GatewayRequest, modelId: string): string {
  const raw =
    req.idempotencyKey ??
    `${req.tenant.workspaceId}:${req.tenant.userId}:${req.taskId ?? ""}:${modelId}:${req.prompt}`;
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function classifyOpenAIError(err: unknown): ProviderGatewayError {
  if (err instanceof ProviderGatewayError) return err;
  const anyErr = err as { status?: number; code?: string; name?: string; message?: string };
  const status = anyErr?.status ?? 502;
  const code = anyErr?.code ?? anyErr?.name ?? "openai_provider_error";

  if (status === 401 || code === "invalid_api_key") {
    return new ProviderGatewayError("OpenAI authentication failed (invalid API key).", {
      statusCode: 401,
      code: "invalid_api_key",
      retryable: false
    });
  }
  if (status === 429 || code === "rate_limit_exceeded") {
    return new ProviderGatewayError("OpenAI rate limit or quota exceeded.", {
      statusCode: 429,
      code: "rate_limit_exceeded",
      retryable: true
    });
  }
  if (status === 400 || status === 404 || code === "model_not_found") {
    return new ProviderGatewayError("OpenAI rejected the model or request parameters.", {
      statusCode: status,
      code: String(code),
      retryable: false
    });
  }
  if (anyErr?.name === "AbortError" || code === "ETIMEDOUT" || code === "APIConnectionTimeoutError") {
    return new ProviderGatewayError("OpenAI request timed out.", {
      statusCode: 504,
      code: "request_timeout",
      retryable: true
    });
  }
  return new ProviderGatewayError("OpenAI provider request failed.", {
    statusCode: status >= 400 ? status : 502,
    code: String(code),
    retryable: status >= 500
  });
}

function resolveOpenAIApiKey(byokApiKey?: string): string | undefined {
  if (byokApiKey && byokApiKey.trim().length > 8) return byokApiKey.trim();
  return process.env.OPENAI_API_KEY?.trim() || undefined;
}

export async function invokeModelGateway(req: GatewayRequest): Promise<GatewayResponse> {
  const cfg = getOpenAIServerConfig();
  const selected = selectModelForTask(req.taskType, req.preferredProvider, req.requestedModel);
  const safePrompt = redactSecrets(req.prompt);
  const safeSystem = req.systemPrompt ? redactSecrets(req.systemPrompt) : undefined;

  const dedupKey = buildDedupKey(req, selected.modelId);
  const existingFlight = inFlightRequests.get(dedupKey);
  if (existingFlight) {
    return existingFlight;
  }

  const run = (async (): Promise<GatewayResponse> => {
    const startedAt = Date.now();
    const openAIKey = resolveOpenAIApiKey(req.byokApiKey);
    const shouldUseOpenAI =
      selected.provider === "openai" &&
      Boolean(openAIKey) &&
      (cfg.enabled || Boolean(req.byokApiKey?.trim()));

    if (shouldUseOpenAI && openAIKey) {
      const reservedUsd = await enforceRateAndBudgetLimits(req);

      const maxOutputTokens = Math.min(
        req.maxOutputTokens ?? cfg.maxOutputTokensCap,
        cfg.maxOutputTokensCap
      );
      const timeoutMs = req.timeoutMs ?? cfg.timeoutMs;
      const client: OpenAIClientLike = testClientFactory
        ? testClientFactory(openAIKey)
        : new OpenAI({ apiKey: openAIKey, timeout: timeoutMs, maxRetries: 0 });

      const inputPayload: string | Array<{ role: "user" | "assistant"; content: string }> =
        req.messages && req.messages.length > 0
          ? [
              ...req.messages.map((m) => ({ role: m.role, content: redactSecrets(m.content) })),
              { role: "user", content: safePrompt }
            ]
          : safePrompt;

      let lastErr: ProviderGatewayError | null = null;
      const maxAttempts = 1 + cfg.maxRetries;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          const response = await client.responses.create(
            {
              model: selected.modelId,
              ...(safeSystem ? { instructions: safeSystem } : {}),
              input: inputPayload,
              max_output_tokens: maxOutputTokens,
              ...(req.responseFormat === "json"
                ? { text: { format: { type: "json_object" } } }
                : {})
            },
            { signal: req.signal, timeout: timeoutMs }
          );

          const latencyMs = Date.now() - startedAt;
          const actualModel = response.model || selected.modelId;
          const inputTokens = response.usage?.input_tokens ?? 0;
          const outputTokens = response.usage?.output_tokens ?? 0;
          const cachedInputTokens = response.usage?.input_tokens_details?.cached_tokens ?? 0;
          const cost = calculateModelCostUsd(
            getModelPricing(actualModel) ? actualModel : selected.modelId,
            inputTokens,
            outputTokens,
            cachedInputTokens
          );
          const text = response.output_text ?? "";

          await reconcileBudgetDelta({
            workspaceId: req.tenant.workspaceId,
            taskId: req.taskId,
            reservedUsd,
            actualUsd: cost
          });

          recordUsage({
            req,
            provider: "openai",
            modelId: actualModel,
            responseId: response.id,
            promptTokens: inputTokens,
            completionTokens: outputTokens,
            cachedInputTokens,
            computeMs: latencyMs,
            estimatedCostUsd: cost,
            status: "success"
          });

          return {
            provider: "openai",
            modelId: actualModel,
            responseId: response.id,
            mode: "live_api",
            text,
            promptTokens: inputTokens,
            completionTokens: outputTokens,
            cachedInputTokens,
            latencyMs,
            estimatedCostUsd: cost,
            supportsLiveVideo: selected.supportsLiveVideo,
            supportsAudioStream: selected.supportsAudioStream
          };
        } catch (err) {
          lastErr = classifyOpenAIError(err);
          if (attempt < maxAttempts && lastErr.retryable && !req.signal?.aborted) {
            await new Promise((r) => setTimeout(r, 350));
            continue;
          }
          break;
        }
      }

      const latencyMs = Date.now() - startedAt;
      recordUsage({
        req,
        provider: "openai",
        modelId: selected.modelId,
        promptTokens: 0,
        completionTokens: 0,
        computeMs: latencyMs,
        estimatedCostUsd: 0,
        status: "failed",
        errorCode: lastErr?.code ?? "openai_provider_error"
      });
      throw lastErr!;
    }

    if (req.requireLiveProvider) {
      throw new ProviderGatewayError(
        `Live provider required for ${selected.provider} (${selected.modelId}), but credentials or OPENAI_ENABLED=true are missing.`,
        { statusCode: 503, code: "live_provider_unavailable", retryable: false }
      );
    }

    // Explicit deterministic fallback when OpenAI is disabled or credentials are missing
    const latencyMs = Date.now() - startedAt;
    const fallback = MODEL_CATALOG[MODEL_CATALOG.length - 1]!;
    const reason = !cfg.enabled
      ? "OPENAI_ENABLED is not true"
      : `No API key configured for ${selected.provider}`;
    const fallbackWarning = `DETERMINISTIC FALLBACK ACTIVE: ${reason} (${selected.modelId}).`;
    const text = `[${fallbackWarning}] Staged objective: ${safePrompt.slice(0, 180)}`;

    recordUsage({
      req,
      provider: fallback.provider,
      modelId: fallback.modelId,
      promptTokens: 0,
      completionTokens: 0,
      computeMs: latencyMs,
      estimatedCostUsd: 0,
      status: "fallback"
    });

    return {
      provider: fallback.provider,
      modelId: fallback.modelId,
      mode: "deterministic_fallback",
      fallbackWarning,
      text,
      promptTokens: 0,
      completionTokens: 0,
      latencyMs,
      estimatedCostUsd: 0,
      supportsLiveVideo: selected.supportsLiveVideo,
      supportsAudioStream: selected.supportsAudioStream
    };
  })();

  inFlightRequests.set(dedupKey, run);
  try {
    return await run;
  } finally {
    inFlightRequests.delete(dedupKey);
  }
}

export function getWorkspaceUsageSummary(workspaceId: string, storePath?: string) {
  const records = readStore(storePath).usageRecords.filter((u) => u.workspaceId === workspaceId);
  const todayPrefix = new Date().toISOString().slice(0, 10);
  const todayRecords = records.filter((r) => r.createdAt.startsWith(todayPrefix));
  return {
    pricingVersion: PRICING_VERSION,
    totalRequests: records.length,
    liveRequests: records.filter((r) => r.status === "success").length,
    failedRequests: records.filter((r) => r.status === "failed").length,
    fallbackRequests: records.filter((r) => r.status === "fallback").length,
    totalCostUsd: Number(records.reduce((s, r) => s + r.estimatedCostUsd, 0).toFixed(8)),
    dailyCostUsd: Number(todayRecords.reduce((s, r) => s + r.estimatedCostUsd, 0).toFixed(8))
  };
}

function recordUsage(params: {
  req: GatewayRequest;
  provider: ModelProvider;
  modelId: string;
  responseId?: string;
  promptTokens: number;
  completionTokens: number;
  cachedInputTokens?: number;
  computeMs: number;
  estimatedCostUsd: number;
  status: "success" | "failed" | "fallback";
  errorCode?: string;
}) {
  const { req } = params;
  mutateStore((state) => {
    const rec: UsageRecord = {
      id: newId("usg"),
      workspaceId: req.tenant.workspaceId,
      userId: req.tenant.userId,
      agentId: req.agentId,
      taskId: req.taskId,
      executionId: req.executionId,
      provider: params.provider,
      modelId: params.modelId,
      responseId: params.responseId,
      taskType: req.taskType,
      promptTokens: params.promptTokens,
      completionTokens: params.completionTokens,
      cachedInputTokens: params.cachedInputTokens,
      computeMs: params.computeMs,
      estimatedCostUsd: params.estimatedCostUsd,
      status: params.status,
      errorCode: params.errorCode,
      pricingVersion: PRICING_VERSION,
      createdAt: new Date().toISOString()
    };
    state.usageRecords.unshift(rec);
  }, req.storePath);
}
