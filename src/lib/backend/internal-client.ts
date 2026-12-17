import { z } from "zod";
import type { TenantContext } from "../contracts/execution.ts";
import { signInternalBackendRequest } from "./auth-hmac.ts";

export const BackendDispatchSchema = z.object({
  queue: z.enum(["agentExecution", "scheduledResponsibilities", "backgroundDelegation"]),
  taskId: z.string().min(1),
  stepIndex: z.number().int().min(0).default(0),
  objective: z.string().min(1).max(2000),
  idempotencyKey: z.string().min(4).max(128)
});

export class HostedBackendError extends Error {
  readonly statusCode: number;
  readonly correlationId: string;

  constructor(message: string, statusCode: number, correlationId: string) {
    super(message);
    this.name = "HostedBackendError";
    this.statusCode = statusCode;
    this.correlationId = correlationId;
  }
}

export async function dispatchToHostedBackend<T = unknown>(params: {
  tenant: TenantContext;
  path: string;
  method?: "GET" | "POST";
  payload?: unknown;
  idempotencyKey?: string;
  timeoutMs?: number;
}): Promise<T> {
  const baseUrl = process.env.KOLLITE_BACKEND_URL?.trim();
  const secret = process.env.KOLLITE_BACKEND_HMAC_SECRET?.trim();
  if (!baseUrl || !secret) {
    throw new HostedBackendError(
      "Hosted backend is not configured (KOLLITE_BACKEND_URL / KOLLITE_BACKEND_HMAC_SECRET).",
      503,
      "unconfigured"
    );
  }

  const method = params.method ?? "POST";
  const body = params.payload ? JSON.stringify(params.payload) : "";
  const timeoutMs = params.timeoutMs ?? 10_000;
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const signedHeaders = signInternalBackendRequest({
      secret,
      method,
      path: params.path,
      body,
      userId: params.tenant.userId,
      workspaceId: params.tenant.workspaceId,
      idempotencyKey: params.idempotencyKey
    });

    try {
      const res = await fetch(`${baseUrl.replace(/\/$/, "")}${params.path}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...signedHeaders
        },
        body: method === "GET" ? undefined : body,
        signal: AbortSignal.timeout(timeoutMs)
      });

      if (res.ok) {
        return (await res.json()) as T;
      }
      const errText = await res.text().catch(() => "");
      const err = new HostedBackendError(
        `Hosted backend returned HTTP ${res.status}: ${errText.slice(0, 200)}`,
        res.status,
        signedHeaders["x-kollite-correlation-id"]
      );
      if (res.status >= 500 && attempt < maxAttempts) {
        lastError = err;
        await new Promise((r) => setTimeout(r, 300));
        continue;
      }
      throw err;
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && !(err instanceof HostedBackendError)) {
        await new Promise((r) => setTimeout(r, 300));
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}
