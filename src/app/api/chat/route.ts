import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireAuthenticatedSession } from "@/lib/auth/session";
import { createAndPlanTask, retrieveRelevantMemory } from "@/lib/execution/engine";
import {
  ProviderGatewayError,
  getWorkspaceUsageSummary,
  invokeModelGateway,
  resolveAllowedOpenAIModel,
  type ModelTaskType
} from "@/lib/gateway/model-gateway";
import {
  appendConversationMessageInSupabase,
  createConversationInSupabase,
  createTaskInSupabase,
  recordUsageInSupabase
} from "@/lib/persistence/supabase-repository";

const chatRequestSchema = z.object({
  prompt: z.string().trim().min(1).max(4000),
  conversationId: z.string().uuid().optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(4000)
      })
    )
    .max(20)
    .optional(),
  modelPreference: z.enum(["Auto", "Reasoning", "Fast"]).optional(),
  requestedModel: z.string().trim().max(64).optional(),
  maxOutputTokens: z.number().int().min(64).max(4096).optional(),
  agentId: z.string().optional(),
  byokApiKey: z.string().optional()
});

export async function POST(req: Request) {
  try {
    const session = await requireAuthenticatedSession();
    const body = await req.json();
    const parsed = chatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid chat request" }, { status: 400 });
    }

    const {
      prompt,
      conversationId: inputConvId,
      messages,
      modelPreference,
      requestedModel,
      maxOutputTokens,
      agentId,
      byokApiKey
    } = parsed.data;

    const allowedModel = requestedModel ? resolveAllowedOpenAIModel(requestedModel) : undefined;
    let memories: Array<{ scope: string; content: string }> = [];
    if (!session.isDevFallback) {
      let mq = session.supabase
        .from("agent_memory")
        .select("scope, content")
        .eq("workspace_id", session.workspaceId)
        .limit(8);
      if (agentId) mq = mq.eq("agent_id", agentId);
      const { data: sbMems, error: memErr } = await mq;
      if (memErr) {
        return NextResponse.json({ error: `Memory lookup failed: ${memErr.message}` }, { status: 500 });
      }
      memories = (sbMems ?? []) as Array<{ scope: string; content: string }>;
    } else {
      memories = retrieveRelevantMemory(session.tenant, prompt, agentId);
    }
    const taskType: ModelTaskType =
      modelPreference === "Reasoning"
        ? "planning"
        : modelPreference === "Fast"
        ? "summarization"
        : "research";

    const systemParts = [
      "You are KOLLITE (by THEKOLLI TECH). Your persistent always-on agent capability is named Beans, and your real-time computer-use capability is named Spirit."
    ];
    if (memories.length > 0) {
      systemParts.push(
        `Relevant memory:\n${memories.map((m) => `- (${m.scope}) ${m.content}`).join("\n")}`
      );
    }

    const gatewayRes = await invokeModelGateway({
      tenant: session.tenant,
      agentId,
      executionId: `chat-${Date.now()}`,
      taskType,
      prompt,
      messages,
      requestedModel: allowedModel,
      maxOutputTokens,
      systemPrompt: systemParts.join("\n\n"),
      byokApiKey
    });

    let conversationId = inputConvId;
    if (!session.isDevFallback) {
      if (!conversationId) {
        const conv = await createConversationInSupabase(session.supabase, session.tenant, {
          title: prompt.slice(0, 80),
          agentId
        });
        conversationId = conv.id;
      }
      await appendConversationMessageInSupabase(session.supabase, session.tenant, {
        conversationId: conversationId!,
        role: "user",
        content: prompt
      });
      await appendConversationMessageInSupabase(session.supabase, session.tenant, {
        conversationId: conversationId!,
        role: "assistant",
        content: gatewayRes.text,
        modelId: gatewayRes.modelId,
        responseId: gatewayRes.responseId
      });
      await recordUsageInSupabase(session.supabase, {
        workspaceId: session.workspaceId,
        userId: session.userId,
        agentId,
        provider: gatewayRes.provider,
        modelId: gatewayRes.modelId,
        responseId: gatewayRes.responseId,
        taskType,
        promptTokens: gatewayRes.promptTokens,
        completionTokens: gatewayRes.completionTokens,
        cachedInputTokens: gatewayRes.cachedInputTokens ?? 0,
        computeMs: gatewayRes.latencyMs,
        estimatedCostUsd: gatewayRes.estimatedCostUsd,
        status: gatewayRes.mode === "live_api" ? "success" : "fallback"
      });
    }

    const lower = prompt.toLowerCase();
    let createdTaskId: string | undefined;
    if (lower.includes("research") || lower.includes("compare") || lower.includes("monitor")) {
      if (!session.isDevFallback) {
        const task = await createTaskInSupabase(session.supabase, session.tenant, {
          objective: prompt.slice(0, 120),
          agentId
        });
        createdTaskId = task.id;
      } else {
        const task = await createAndPlanTask(session.tenant, {
          objective: prompt.slice(0, 120),
          agentId
        });
        createdTaskId = task.id;
      }
    }

    let workspaceUsage = getWorkspaceUsageSummary(session.workspaceId);
    if (!session.isDevFallback) {
      const { data: usageRows } = await session.supabase
        .from("usage_records")
        .select("status, estimated_cost_usd, created_at")
        .eq("workspace_id", session.workspaceId);
      const rows = usageRows ?? [];
      const todayPrefix = new Date().toISOString().slice(0, 10);
      workspaceUsage = {
        pricingVersion: workspaceUsage.pricingVersion,
        totalRequests: rows.length,
        liveRequests: rows.filter((r) => r.status === "success").length,
        failedRequests: rows.filter((r) => r.status === "failed").length,
        fallbackRequests: rows.filter((r) => r.status === "fallback").length,
        totalCostUsd: Number(
          rows.reduce((s, r) => s + Number(r.estimated_cost_usd ?? 0), 0).toFixed(8)
        ),
        dailyCostUsd: Number(
          rows
            .filter((r) => String(r.created_at ?? "").startsWith(todayPrefix))
            .reduce((s, r) => s + Number(r.estimated_cost_usd ?? 0), 0)
            .toFixed(8)
        )
      };
    }

    return NextResponse.json({
      reply: gatewayRes.text,
      conversationId,
      provider: gatewayRes.provider,
      modelId: gatewayRes.modelId,
      responseId: gatewayRes.responseId,
      mode: gatewayRes.mode,
      fallbackWarning: gatewayRes.fallbackWarning,
      memoriesUsed: memories.length,
      latencyMs: gatewayRes.latencyMs,
      tokenUsage: {
        promptTokens: gatewayRes.promptTokens,
        completionTokens: gatewayRes.completionTokens,
        cachedInputTokens: gatewayRes.cachedInputTokens ?? 0,
        estimatedCostUsd: gatewayRes.estimatedCostUsd
      },
      workspaceUsage,
      createdTaskId
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    if (err instanceof ProviderGatewayError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          retryable: err.retryable,
          retryAfterSeconds: err.retryAfterSeconds
        },
        {
          status: err.statusCode,
          headers: err.retryAfterSeconds
            ? { "Retry-After": String(err.retryAfterSeconds) }
            : undefined
        }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Chat request failed" },
      { status: 500 }
    );
  }
}
