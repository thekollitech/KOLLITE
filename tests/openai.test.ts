import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  ProviderGatewayError,
  invokeModelGateway,
  resetGatewayGuardsForTest,
  resolveAllowedOpenAIModel,
  setOpenAIClientFactoryForTest
} from "../src/lib/gateway/model-gateway.ts";
import { calculateModelCostUsd } from "../src/lib/gateway/pricing.ts";
import { readStore } from "../src/lib/runtime/store.ts";

function tempStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kollite-openai-"));
  return path.join(dir, "store.json");
}

const TENANT = { workspaceId: "ws-openai-test", userId: "usr-openai-test" };

test("OPENAI PRICING: gpt-6-luna standard rates ($0.10/1M in, $0.50/1M out)", () => {
  const cost = calculateModelCostUsd("gpt-6-luna", 1_000_000, 1_000_000, 0);
  assert.equal(cost, 0.6);
  const smallCost = calculateModelCostUsd("gpt-6-luna", 1000, 500, 0);
  assert.equal(smallCost, 0.00035);
});

test("OPENAI ALLOWLIST: rejects arbitrary client-provided model names", () => {
  assert.equal(resolveAllowedOpenAIModel("gpt-6-luna"), "gpt-6-luna");
  assert.throws(
    () => resolveAllowedOpenAIModel("evil-unapproved-model"),
    (err: unknown) =>
      err instanceof ProviderGatewayError &&
      err.statusCode === 400 &&
      err.code === "invalid_model_not_allowlisted"
  );
});

test("TEST OPENAI-6: missing API credentials activate explicit deterministic fallback", async () => {
  const storePath = tempStore();
  const prevKey = process.env.OPENAI_API_KEY;
  const prevEnabled = process.env.OPENAI_ENABLED;
  delete process.env.OPENAI_API_KEY;
  process.env.OPENAI_ENABLED = "true";
  resetGatewayGuardsForTest();
  setOpenAIClientFactoryForTest(null);

  try {
    const res = await invokeModelGateway({
      tenant: TENANT,
      taskType: "research",
      prompt: "Summarize workspace status",
      storePath
    });
    assert.equal(res.mode, "deterministic_fallback");
    assert.equal(res.provider, "local_deterministic");
    assert.equal(res.estimatedCostUsd, 0);
    assert.match(res.fallbackWarning ?? "", /DETERMINISTIC FALLBACK ACTIVE/);

    const usage = readStore(storePath).usageRecords[0];
    assert.equal(usage?.status, "fallback");
    assert.equal(usage?.estimatedCostUsd, 0);
  } finally {
    if (prevKey !== undefined) process.env.OPENAI_API_KEY = prevKey;
    else delete process.env.OPENAI_API_KEY;
    if (prevEnabled !== undefined) process.env.OPENAI_ENABLED = prevEnabled;
    else delete process.env.OPENAI_ENABLED;
  }
});

test("TEST OPENAI-2 & OPENAI-5 (mocked): Responses API extracts model, responseId, tokens, and records cost", async () => {
  const storePath = tempStore();
  const prevKey = process.env.OPENAI_API_KEY;
  const prevEnabled = process.env.OPENAI_ENABLED;
  process.env.OPENAI_API_KEY = "sk-test-fake-secret-value-12345";
  process.env.OPENAI_ENABLED = "true";
  resetGatewayGuardsForTest();

  setOpenAIClientFactoryForTest(() => ({
    responses: {
      create: async (params) => {
        assert.equal(params.model, "gpt-4.1-mini");
        assert.deepEqual(params.text, { format: { type: "json_object" } });
        return {
          id: "resp_mock_001",
          model: "gpt-4.1-mini",
          output_text: '{"status":"ok"}',
          usage: {
            input_tokens: 2000,
            output_tokens: 1000,
            input_tokens_details: { cached_tokens: 0 }
          }
        };
      }
    }
  }));

  try {
    const res = await invokeModelGateway({
      tenant: TENANT,
      agentId: "agent-1",
      taskId: "task-1",
      executionId: "exec-1",
      taskType: "research",
      responseFormat: "json",
      prompt: "Hello KOLLITE",
      storePath
    });

    assert.equal(res.mode, "live_api");
    assert.equal(res.provider, "openai");
    assert.equal(res.modelId, "gpt-4.1-mini");
    assert.equal(res.responseId, "resp_mock_001");
    assert.equal(res.promptTokens, 2000);
    assert.equal(res.completionTokens, 1000);
    // gpt-4.1-mini: 2000 * 0.40/1M + 1000 * 1.60/1M = 0.0008 + 0.0016 = 0.0024
    assert.equal(res.estimatedCostUsd, 0.0024);

    const rec = readStore(storePath).usageRecords[0];
    assert.equal(rec?.responseId, "resp_mock_001");
    assert.equal(rec?.agentId, "agent-1");
    assert.equal(rec?.executionId, "exec-1");
    assert.equal(rec?.status, "success");
    assert.equal(rec?.estimatedCostUsd, 0.0024);
  } finally {
    setOpenAIClientFactoryForTest(null);
    if (prevKey !== undefined) process.env.OPENAI_API_KEY = prevKey;
    else delete process.env.OPENAI_API_KEY;
    if (prevEnabled !== undefined) process.env.OPENAI_ENABLED = prevEnabled;
    else delete process.env.OPENAI_ENABLED;
  }
});

test("TEST OPENAI-7 & OPENAI-8: invalid API key and rate limit throw ProviderGatewayError without leaking secrets", async () => {
  const storePath = tempStore();
  const prevKey = process.env.OPENAI_API_KEY;
  const prevEnabled = process.env.OPENAI_ENABLED;
  const fakeSecret = "sk-test-super-secret-key-987654";
  process.env.OPENAI_API_KEY = fakeSecret;
  process.env.OPENAI_ENABLED = "true";
  resetGatewayGuardsForTest();

  // 401 invalid API key -> no retry, no silent fallback, no secret leak
  setOpenAIClientFactoryForTest(() => ({
    responses: {
      create: async () => {
        const err = new Error(`Incorrect API key provided: ${fakeSecret}`) as Error & { status: number };
        err.status = 401;
        throw err;
      }
    }
  }));

  try {
    await assert.rejects(
      () =>
        invokeModelGateway({
          tenant: TENANT,
          taskType: "classification",
          prompt: `Test with ${fakeSecret}`,
          storePath
        }),
      (err: unknown) => {
        assert.ok(err instanceof ProviderGatewayError);
        assert.equal(err.statusCode, 401);
        assert.equal(err.code, "invalid_api_key");
        assert.ok(!err.message.includes(fakeSecret), "API key must never appear in error");
        return true;
      }
    );

    const failedRec = readStore(storePath).usageRecords[0];
    assert.equal(failedRec?.status, "failed");
    assert.equal(failedRec?.errorCode, "invalid_api_key");
    assert.ok(!JSON.stringify(failedRec).includes(fakeSecret));

    // 429 rate limit -> bounded retry (2 attempts max), then throws ProviderGatewayError
    let attempts = 0;
    setOpenAIClientFactoryForTest(() => ({
      responses: {
        create: async () => {
          attempts++;
          const err = new Error("Rate limit exceeded") as Error & { status: number };
          err.status = 429;
          throw err;
        }
      }
    }));

    await assert.rejects(
      () =>
        invokeModelGateway({
          tenant: TENANT,
          taskType: "classification",
          prompt: "Rate limit test",
          storePath
        }),
      (err: unknown) =>
        err instanceof ProviderGatewayError &&
        err.statusCode === 429 &&
        err.code === "rate_limit_exceeded"
    );
    assert.equal(attempts, 2, "Must perform at most 1 bounded retry on 429");
  } finally {
    setOpenAIClientFactoryForTest(null);
    if (prevKey !== undefined) process.env.OPENAI_API_KEY = prevKey;
    else delete process.env.OPENAI_API_KEY;
    if (prevEnabled !== undefined) process.env.OPENAI_ENABLED = prevEnabled;
    else delete process.env.OPENAI_ENABLED;
  }
});

test("OPENAI TIMEOUT & STRICT LIVE: timeout returns 504 and requireLiveProvider refuses silent fallback", async () => {
  const storePath = tempStore();
  const prevKey = process.env.OPENAI_API_KEY;
  const prevEnabled = process.env.OPENAI_ENABLED;
  delete process.env.OPENAI_API_KEY;
  process.env.OPENAI_ENABLED = "true";
  resetGatewayGuardsForTest();

  await assert.rejects(
    () =>
      invokeModelGateway({
        tenant: TENANT,
        taskType: "planning",
        requireLiveProvider: true,
        prompt: "Must not fallback",
        storePath
      }),
    (err: unknown) =>
      err instanceof ProviderGatewayError &&
      err.statusCode === 503 &&
      err.code === "live_provider_unavailable"
  );

  process.env.OPENAI_API_KEY = "sk-test-timeout-12345";
  setOpenAIClientFactoryForTest(() => ({
    responses: {
      create: async () => {
        const err = new Error("Request timed out") as Error & { code: string };
        err.code = "ETIMEDOUT";
        throw err;
      }
    }
  }));

  try {
    await assert.rejects(
      () =>
        invokeModelGateway({
          tenant: TENANT,
          taskType: "planning",
          prompt: "Timeout test",
          storePath
        }),
      (err: unknown) =>
        err instanceof ProviderGatewayError &&
        err.statusCode === 504 &&
        err.code === "request_timeout"
    );
  } finally {
    setOpenAIClientFactoryForTest(null);
    if (prevKey !== undefined) process.env.OPENAI_API_KEY = prevKey;
    else delete process.env.OPENAI_API_KEY;
    if (prevEnabled !== undefined) process.env.OPENAI_ENABLED = prevEnabled;
    else delete process.env.OPENAI_ENABLED;
  }
});
