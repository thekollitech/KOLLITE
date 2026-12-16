import test from "node:test";
import assert from "node:assert/strict";
import { loadServerEnv } from "../src/lib/runtime/env.ts";
import { invokeModelGateway } from "../src/lib/gateway/model-gateway.ts";
import { closeRateLimiterRedis } from "../src/lib/gateway/rate-limiter.ts";
import { DEFAULT_TENANT } from "../src/lib/runtime/store.ts";

loadServerEnv();

const hasLiveOpenAI =
  process.env.OPENAI_ENABLED === "true" && Boolean(process.env.OPENAI_API_KEY?.trim());

test(
  "LIVE OPENAI-1..5: real Responses API call, model, responseId, tokenUsage, and cost",
  { skip: !hasLiveOpenAI ? "BLOCKED: OPENAI_API_KEY or OPENAI_ENABLED=true not set" : false },
  async () => {
    try {
      const res = await invokeModelGateway({
        tenant: DEFAULT_TENANT,
        taskType: "classification",
        prompt: "Reply with exactly: KOLLITE_LIVE_OK",
        maxOutputTokens: 64
      });

      assert.equal(res.mode, "live_api");
      assert.equal(res.provider, "openai");
      assert.ok(res.responseId, "Expected OpenAI responseId");
      assert.ok(res.text.length > 0, "Expected non-empty generated text");
      assert.ok(res.promptTokens > 0, "Expected input_tokens > 0");
      assert.ok(res.completionTokens > 0, "Expected output_tokens > 0");
      assert.ok(res.estimatedCostUsd >= 0);
    } finally {
      await closeRateLimiterRedis();
    }
  }
);
