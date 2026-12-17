import http from "node:http";
import { z } from "zod";
import { loadServerEnv } from "../lib/runtime/env.ts";
import { verifyInternalBackendRequest } from "../lib/backend/auth-hmac.ts";
import { BackendDispatchSchema } from "../lib/backend/internal-client.ts";
import {
  RateLimitError,
  checkAndConsumeRateLimit,
  reconcileBudgetDelta,
  reserveBudgetOrThrow
} from "../lib/gateway/rate-limiter.ts";
import { createKolliteQueues } from "../workers/queues.ts";

loadServerEnv();

const consumeSchema = z.object({
  maxUserPerMin: z.number().int().min(1).max(10_000),
  maxWorkspacePerMin: z.number().int().min(1).max(20_000)
});

const budgetReserveSchema = z.object({
  taskId: z.string().optional(),
  estimatedReserveUsd: z.number().positive(),
  dailyWorkspaceBudgetUsd: z.number().positive(),
  maxTaskBudgetUsd: z.number().positive()
});

const budgetReconcileSchema = z.object({
  taskId: z.string().optional(),
  reservedUsd: z.number(),
  actualUsd: z.number()
});

export function createHostedBackendServer(hmacSecret: string) {
  return http.createServer(async (req, res) => {
    const url = req.url ?? "/";
    if (req.method === "GET" && url === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok", service: "kollite-hosted-backend" }));
      return;
    }

    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(Buffer.from(chunk));
    }
    const body = Buffer.concat(chunks).toString("utf8");

    const hdrs: Record<string, string | undefined> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      hdrs[k.toLowerCase()] = Array.isArray(v) ? v[0] : v;
    }

    const auth = verifyInternalBackendRequest({
      secret: hmacSecret,
      method: req.method ?? "GET",
      path: url,
      body,
      headers: hdrs
    });
    if (!auth.ok) {
      res.writeHead(auth.status, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: auth.error }));
      return;
    }

    try {
      const jsonBody = body ? JSON.parse(body) : {};

      if (req.method === "POST" && url === "/internal/ratelimit/consume") {
        const parsed = consumeSchema.safeParse(jsonBody);
        if (!parsed.success) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Invalid rate-limit payload" }));
          return;
        }
        await checkAndConsumeRateLimit({
          userId: auth.userId,
          workspaceId: auth.workspaceId,
          maxUserPerMin: parsed.data.maxUserPerMin,
          maxWorkspacePerMin: parsed.data.maxWorkspacePerMin
        });
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, correlationId: auth.correlationId }));
        return;
      }

      if (req.method === "POST" && url === "/internal/ratelimit/budget-reserve") {
        const parsed = budgetReserveSchema.safeParse(jsonBody);
        if (!parsed.success) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Invalid budget reserve payload" }));
          return;
        }
        await reserveBudgetOrThrow({
          workspaceId: auth.workspaceId,
          userId: auth.userId,
          ...parsed.data
        });
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, correlationId: auth.correlationId }));
        return;
      }

      if (req.method === "POST" && url === "/internal/ratelimit/budget-reconcile") {
        const parsed = budgetReconcileSchema.safeParse(jsonBody);
        if (!parsed.success) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Invalid budget reconcile payload" }));
          return;
        }
        await reconcileBudgetDelta({
          workspaceId: auth.workspaceId,
          userId: auth.userId,
          ...parsed.data
        });
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, correlationId: auth.correlationId }));
        return;
      }

      if (req.method === "POST" && url === "/internal/jobs/enqueue") {
        const parsed = BackendDispatchSchema.safeParse(jsonBody);
        if (!parsed.success) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Invalid job payload" }));
          return;
        }
        const queues = createKolliteQueues();
        if (!queues) {
          res.writeHead(503, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Redis queues unavailable" }));
          return;
        }
        const job = await queues.agentExecution.add(
          parsed.data.queue,
          {
            tenant: { userId: auth.userId, workspaceId: auth.workspaceId },
            taskId: parsed.data.taskId,
            stepIndex: parsed.data.stepIndex,
            summary: parsed.data.objective,
            objective: parsed.data.objective
          },
          { jobId: parsed.data.idempotencyKey }
        );
        res.writeHead(202, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ accepted: true, jobId: job.id, correlationId: auth.correlationId }));
        return;
      }

      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Not found" }));
    } catch (err) {
      if (err instanceof RateLimitError) {
        res.writeHead(err.statusCode, {
          "Content-Type": "application/json",
          ...(err.retryAfterSeconds ? { "Retry-After": String(err.retryAfterSeconds) } : {})
        });
        res.end(
          JSON.stringify({
            error: err.message,
            code: err.code,
            retryAfterSeconds: err.retryAfterSeconds
          })
        );
        return;
      }
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Internal backend error" }));
    }
  });
}

// Start standalone server only when executed directly
const isMain = process.argv[1]?.endsWith("server.ts");
if (isMain) {
  const port = Number(process.env.KOLLITE_BACKEND_PORT ?? 4100);
  const secret = process.env.KOLLITE_BACKEND_HMAC_SECRET;
  if (!secret) {
    console.error("[KOLLITE Backend] KOLLITE_BACKEND_HMAC_SECRET is required.");
    process.exit(1);
  }
  const server = createHostedBackendServer(secret);
  server.listen(port, "0.0.0.0", () => {
    console.log(`[KOLLITE Backend] Listening on :${port}`);
  });
}
