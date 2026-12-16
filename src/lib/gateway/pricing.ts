export const PRICING_VERSION = "2026-12-01";

export interface ModelPricing {
  provider: "openai" | "anthropic" | "google" | "local_deterministic";
  modelId: string;
  inputPer1MTokensUsd: number;
  outputPer1MTokensUsd: number;
  cachedInputPer1MTokensUsd?: number;
  supportsLiveVideo: boolean;
  supportsAudioStream: boolean;
  supportsTools: boolean;
}

export const OPENAI_ALLOWED_MODELS = [
  "gpt-6-luna",
  "gpt-4.1-mini",
  "gpt-4.1"
] as const;

export type AllowedOpenAIModel = (typeof OPENAI_ALLOWED_MODELS)[number];

export const MODEL_PRICING_TABLE: ModelPricing[] = [
  {
    provider: "openai",
    modelId: "gpt-6-luna",
    inputPer1MTokensUsd: 0.1,
    outputPer1MTokensUsd: 0.5,
    cachedInputPer1MTokensUsd: 0.025,
    supportsLiveVideo: false,
    supportsAudioStream: false,
    supportsTools: true
  },
  {
    provider: "openai",
    modelId: "gpt-4.1-mini",
    inputPer1MTokensUsd: 0.4,
    outputPer1MTokensUsd: 1.6,
    supportsLiveVideo: false,
    supportsAudioStream: false,
    supportsTools: true
  },
  {
    provider: "openai",
    modelId: "gpt-4.1",
    inputPer1MTokensUsd: 2.0,
    outputPer1MTokensUsd: 8.0,
    supportsLiveVideo: false,
    supportsAudioStream: false,
    supportsTools: true
  },
  {
    provider: "google",
    modelId: "gemini-2.5-flash",
    inputPer1MTokensUsd: 0.15,
    outputPer1MTokensUsd: 0.6,
    supportsLiveVideo: true,
    supportsAudioStream: true,
    supportsTools: true
  },
  {
    provider: "anthropic",
    modelId: "claude-sonnet-4",
    inputPer1MTokensUsd: 3.0,
    outputPer1MTokensUsd: 15.0,
    supportsLiveVideo: false,
    supportsAudioStream: false,
    supportsTools: true
  },
  {
    provider: "local_deterministic",
    modelId: "kollite-deterministic-planner",
    inputPer1MTokensUsd: 0,
    outputPer1MTokensUsd: 0,
    supportsLiveVideo: false,
    supportsAudioStream: false,
    supportsTools: true
  }
];

export function getModelPricing(modelId: string): ModelPricing | undefined {
  return MODEL_PRICING_TABLE.find((m) => m.modelId === modelId);
}

export function calculateModelCostUsd(
  modelId: string,
  inputTokens: number,
  outputTokens: number,
  cachedInputTokens = 0
): number {
  const pricing = getModelPricing(modelId);
  if (!pricing) return 0;

  const safeCached = Math.max(0, Math.min(cachedInputTokens, inputTokens));
  const uncachedInput = Math.max(0, inputTokens - safeCached);
  const cachedRate = pricing.cachedInputPer1MTokensUsd ?? pricing.inputPer1MTokensUsd;

  const cost =
    (uncachedInput / 1_000_000) * pricing.inputPer1MTokensUsd +
    (safeCached / 1_000_000) * cachedRate +
    (Math.max(0, outputTokens) / 1_000_000) * pricing.outputPer1MTokensUsd;

  return Number(cost.toFixed(8));
}
