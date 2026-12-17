import crypto from "node:crypto";

const REPLAY_WINDOW_MS = 5 * 60_000;
const seenNonces = new Map<string, number>();

export interface SignedRequestHeaders {
  [key: string]: string | undefined;
  "x-kollite-timestamp": string;
  "x-kollite-nonce": string;
  "x-kollite-signature": string;
  "x-kollite-correlation-id": string;
  "x-kollite-user-id": string;
  "x-kollite-workspace-id": string;
  "x-idempotency-key"?: string;
}

export function signInternalBackendRequest(params: {
  secret: string;
  method: string;
  path: string;
  body: string;
  userId: string;
  workspaceId: string;
  correlationId?: string;
  idempotencyKey?: string;
  timestampMs?: number;
  nonce?: string;
}): SignedRequestHeaders {
  const timestamp = String(params.timestampMs ?? Date.now());
  const nonce = params.nonce ?? crypto.randomBytes(16).toString("hex");
  const correlationId = params.correlationId ?? crypto.randomUUID();

  const canonical = [
    params.method.toUpperCase(),
    params.path,
    timestamp,
    nonce,
    params.userId,
    params.workspaceId,
    crypto.createHash("sha256").update(params.body).digest("hex")
  ].join("\n");

  const signature = crypto
    .createHmac("sha256", params.secret)
    .update(canonical)
    .digest("hex");

  return {
    "x-kollite-timestamp": timestamp,
    "x-kollite-nonce": nonce,
    "x-kollite-signature": signature,
    "x-kollite-correlation-id": correlationId,
    "x-kollite-user-id": params.userId,
    "x-kollite-workspace-id": params.workspaceId,
    ...(params.idempotencyKey ? { "x-idempotency-key": params.idempotencyKey } : {})
  };
}

export function verifyInternalBackendRequest(params: {
  secret: string;
  method: string;
  path: string;
  body: string;
  headers: Record<string, string | undefined>;
  nowMs?: number;
}): { ok: true; userId: string; workspaceId: string; correlationId: string } | { ok: false; status: number; error: string } {
  const tsRaw = params.headers["x-kollite-timestamp"];
  const nonce = params.headers["x-kollite-nonce"];
  const signature = params.headers["x-kollite-signature"];
  const userId = params.headers["x-kollite-user-id"];
  const workspaceId = params.headers["x-kollite-workspace-id"];
  const correlationId = params.headers["x-kollite-correlation-id"] ?? "";

  if (!tsRaw || !nonce || !signature || !userId || !workspaceId) {
    return { ok: false, status: 401, error: "Missing required backend authentication headers." };
  }

  const ts = Number(tsRaw);
  const now = params.nowMs ?? Date.now();
  if (!Number.isFinite(ts) || Math.abs(now - ts) > REPLAY_WINDOW_MS) {
    return { ok: false, status: 401, error: "Request timestamp outside replay window." };
  }

  // Prune expired nonces and reject replays
  for (const [k, exp] of seenNonces.entries()) {
    if (exp < now) seenNonces.delete(k);
  }
  if (seenNonces.has(nonce)) {
    return { ok: false, status: 409, error: "Replay detected: nonce already used." };
  }

  const canonical = [
    params.method.toUpperCase(),
    params.path,
    tsRaw,
    nonce,
    userId,
    workspaceId,
    crypto.createHash("sha256").update(params.body).digest("hex")
  ].join("\n");

  const expected = crypto.createHmac("sha256", params.secret).update(canonical).digest("hex");
  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { ok: false, status: 401, error: "Invalid HMAC signature." };
  }

  seenNonces.set(nonce, now + REPLAY_WINDOW_MS);
  return { ok: true, userId, workspaceId, correlationId };
}

export function resetReplayCacheForTest(): void {
  seenNonces.clear();
}
