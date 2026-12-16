import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TenantContext } from "../contracts/execution.ts";
import { evaluateActionPolicy } from "../policy/policy-engine.ts";
import { assertTenantAccess, newId } from "../runtime/store.ts";

export type BrowserSessionStatus =
  | "active"
  | "paused_for_login"
  | "paused_for_approval"
  | "user_takeover"
  | "orphaned"
  | "expired"
  | "ended";

export interface LiveBrowserSession {
  id: string;
  workspaceId: string;
  userId: string;
  status: BrowserSessionStatus;
  currentUrl: string;
  title: string;
  lastScreenshotBase64?: string;
  createdAt: string;
  expiresAt?: string;
  recoveryMetadata?: Record<string, unknown>;
}

interface InternalBrowserHandle {
  meta: LiveBrowserSession;
  context: BrowserContext;
  page: Page;
}

const DEFAULT_TTL_MS = 30 * 60_000;
let sharedBrowser: Browser | null = null;
const sessions = new Map<string, InternalBrowserHandle>();

async function getBrowser(): Promise<Browser> {
  if (!sharedBrowser || !sharedBrowser.isConnected()) {
    sharedBrowser = await chromium.launch({ headless: true });
  }
  return sharedBrowser;
}

function assertBrowserOwnership(meta: { workspaceId: string; userId: string }, tenant: TenantContext) {
  assertTenantAccess(meta.workspaceId, tenant);
  if (meta.userId !== tenant.userId) {
    throw new Error("Forbidden: browser session belongs to another user.");
  }
}

async function syncBrowserSessionToSupabase(
  sb: SupabaseClient | undefined,
  meta: LiveBrowserSession,
  ended = false
) {
  if (!sb) return;
  const { error } = await sb
    .from("browser_sessions")
    .update({
      status: meta.status,
      current_url: meta.currentUrl,
      title: meta.title,
      last_activity_at: new Date().toISOString(),
      recovery_metadata: meta.recoveryMetadata ?? {},
      ...(ended ? { ended_at: new Date().toISOString() } : {})
    })
    .eq("id", meta.id)
    .eq("workspace_id", meta.workspaceId);
  if (error) {
    throw new Error(`Supabase browser_sessions update failed: ${error.message}`);
  }
}

export async function listBrowserSessions(
  tenant: TenantContext,
  sb?: SupabaseClient
): Promise<LiveBrowserSession[]> {
  if (sb) {
    // Expire overdue active sessions first
    await sb
      .from("browser_sessions")
      .update({ status: "expired", ended_at: new Date().toISOString() })
      .eq("workspace_id", tenant.workspaceId)
      .in("status", ["active", "paused_for_login", "paused_for_approval", "user_takeover"])
      .lt("expires_at", new Date().toISOString());

    const { data, error } = await sb
      .from("browser_sessions")
      .select("*")
      .eq("workspace_id", tenant.workspaceId)
      .order("created_at", { ascending: false })
      .limit(25);
    if (error) throw new Error(`Supabase listBrowserSessions failed: ${error.message}`);
    return (data ?? []).map((row) => ({
      id: row.id,
      workspaceId: row.workspace_id,
      userId: row.user_id,
      status: row.status as BrowserSessionStatus,
      currentUrl: row.current_url ?? "",
      title: row.title ?? "",
      createdAt: row.created_at,
      expiresAt: row.expires_at ?? undefined,
      recoveryMetadata: row.recovery_metadata ?? {}
    }));
  }
  return Array.from(sessions.values())
    .map((h) => h.meta)
    .filter((m) => m.workspaceId === tenant.workspaceId);
}

export async function launchPlaywrightSession(
  tenant: TenantContext,
  initialUrl?: string,
  opts: { supabase?: SupabaseClient; ttlMs?: number } = {}
): Promise<LiveBrowserSession> {
  const browser = await getBrowser();
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  if (initialUrl) {
    await page.goto(initialUrl, { waitUntil: "domcontentloaded", timeout: 20_000 });
  }

  const shot = await page.screenshot({ type: "png" });
  const now = new Date();
  const expiresAt = new Date(now.getTime() + (opts.ttlMs ?? DEFAULT_TTL_MS)).toISOString();
  const currentUrl = page.url();
  const title = await page.title();
  const recoveryMetadata = {
    pid: process.pid,
    lastUrl: currentUrl,
    canRecoverLiveProcess: false
  };

  let id = newId("bs");
  let createdAt = now.toISOString();

  if (opts.supabase) {
    const { data, error } = await opts.supabase
      .from("browser_sessions")
      .insert({
        workspace_id: tenant.workspaceId,
        user_id: tenant.userId,
        current_url: currentUrl,
        title,
        status: "active",
        expires_at: expiresAt,
        last_activity_at: now.toISOString(),
        recovery_metadata: recoveryMetadata
      })
      .select("*")
      .single();
    if (error || !data) {
      await context.close();
      throw new Error(`Supabase browser_sessions insert failed: ${error?.message ?? "unknown"}`);
    }
    id = data.id;
    createdAt = data.created_at;
  }

  const meta: LiveBrowserSession = {
    id,
    workspaceId: tenant.workspaceId,
    userId: tenant.userId,
    status: "active",
    currentUrl,
    title,
    lastScreenshotBase64: shot.toString("base64"),
    createdAt,
    expiresAt,
    recoveryMetadata
  };

  sessions.set(meta.id, { meta, context, page });
  return meta;
}

async function resolveLiveHandleOrDetectOrphan(
  tenant: TenantContext,
  sessionId: string,
  sb?: SupabaseClient
): Promise<InternalBrowserHandle> {
  const handle = sessions.get(sessionId);
  if (handle) {
    assertBrowserOwnership(handle.meta, tenant);
    if (handle.meta.expiresAt && Date.parse(handle.meta.expiresAt) < Date.now()) {
      handle.meta.status = "expired";
      await handle.context.close().catch(() => {});
      sessions.delete(sessionId);
      await syncBrowserSessionToSupabase(sb, handle.meta, true);
      throw new Error("Browser session expired.");
    }
    return handle;
  }

  if (sb) {
    const { data, error } = await sb
      .from("browser_sessions")
      .select("*")
      .eq("id", sessionId)
      .eq("workspace_id", tenant.workspaceId)
      .single();
    if (!error && data) {
      assertBrowserOwnership({ workspaceId: data.workspace_id, userId: data.user_id }, tenant);
      // Mark orphaned honestly — never pretend a live Chromium process exists after restart
      if (data.status === "active" || data.status === "paused_for_approval") {
        await sb
          .from("browser_sessions")
          .update({
            status: "orphaned",
            ended_at: new Date().toISOString(),
            recovery_metadata: {
              ...(data.recovery_metadata ?? {}),
              orphanedAt: new Date().toISOString(),
              lastUrl: data.current_url,
              reason: "Live Chromium process lost (server restart or timeout); relaunch required."
            }
          })
          .eq("id", sessionId)
          .eq("workspace_id", tenant.workspaceId);
      }
      throw new Error(
        `Browser session ${sessionId} is orphaned (live Chromium process no longer active). Relaunch from lastUrl: ${data.current_url ?? "about:blank"}`
      );
    }
  }
  throw new Error("Browser session not found.");
}

export async function navigatePlaywrightSession(
  tenant: TenantContext,
  sessionId: string,
  url: string,
  sb?: SupabaseClient
): Promise<LiveBrowserSession> {
  const handle = await resolveLiveHandleOrDetectOrphan(tenant, sessionId, sb);
  if (handle.meta.status === "user_takeover") {
    throw new Error("Blocked: User has control (user_takeover).");
  }

  await handle.page.goto(url, { waitUntil: "domcontentloaded", timeout: 20_000 });
  const shot = await handle.page.screenshot({ type: "png" });
  handle.meta.currentUrl = handle.page.url();
  handle.meta.title = await handle.page.title();
  handle.meta.lastScreenshotBase64 = shot.toString("base64");
  handle.meta.recoveryMetadata = {
    ...(handle.meta.recoveryMetadata ?? {}),
    lastUrl: handle.meta.currentUrl
  };
  await syncBrowserSessionToSupabase(sb, handle.meta);
  return handle.meta;
}

export async function actInPlaywrightSession(
  tenant: TenantContext,
  sessionId: string,
  action:
    | { type: "click_selector"; selector: string }
    | { type: "fill_selector"; selector: string; value: string }
    | { type: "submit_form"; selector: string },
  sb?: SupabaseClient
): Promise<{ executed: boolean; reason: string; session: LiveBrowserSession }> {
  const handle = await resolveLiveHandleOrDetectOrphan(tenant, sessionId, sb);

  if (handle.meta.status === "user_takeover") {
    return {
      executed: false,
      reason: "Blocked: User has control.",
      session: handle.meta
    };
  }

  if (action.type === "submit_form") {
    const policy = evaluateActionPolicy({
      tenant,
      actionClass: "EXTERNAL_SIDE_EFFECT",
      actionSummary: `Submit form (${action.selector}) on ${handle.meta.currentUrl}`,
      destination: handle.meta.currentUrl,
      sessionId
    });
    if (!policy.allowed) {
      handle.meta.status = "paused_for_approval";
      await syncBrowserSessionToSupabase(sb, handle.meta);
      return { executed: false, reason: policy.reason, session: handle.meta };
    }
  }

  if (action.type === "click_selector") {
    await handle.page.click(action.selector, { timeout: 10_000 });
  } else if (action.type === "fill_selector") {
    await handle.page.fill(action.selector, action.value, { timeout: 10_000 });
  } else if (action.type === "submit_form") {
    await handle.page.click(action.selector, { timeout: 10_000 });
  }

  const shot = await handle.page.screenshot({ type: "png" });
  handle.meta.currentUrl = handle.page.url();
  handle.meta.title = await handle.page.title();
  handle.meta.lastScreenshotBase64 = shot.toString("base64");
  handle.meta.recoveryMetadata = {
    ...(handle.meta.recoveryMetadata ?? {}),
    lastUrl: handle.meta.currentUrl
  };
  await syncBrowserSessionToSupabase(sb, handle.meta);
  return { executed: true, reason: "Executed", session: handle.meta };
}

export async function takeoverPlaywrightSession(
  tenant: TenantContext,
  sessionId: string,
  sb?: SupabaseClient
): Promise<LiveBrowserSession> {
  const handle = await resolveLiveHandleOrDetectOrphan(tenant, sessionId, sb);
  handle.meta.status = "user_takeover";
  await syncBrowserSessionToSupabase(sb, handle.meta);
  return handle.meta;
}

export async function closePlaywrightSession(
  tenant: TenantContext,
  sessionId: string,
  sb?: SupabaseClient
): Promise<LiveBrowserSession> {
  const handle = await resolveLiveHandleOrDetectOrphan(tenant, sessionId, sb);
  await handle.context.close();
  handle.meta.status = "ended";
  sessions.delete(sessionId);
  await syncBrowserSessionToSupabase(sb, handle.meta, true);
  return handle.meta;
}

export function clearInMemoryBrowserHandlesForTest(): void {
  sessions.clear();
}

export async function shutdownPlaywrightPool(): Promise<void> {
  for (const h of sessions.values()) {
    await h.context.close().catch(() => {});
  }
  sessions.clear();
  if (sharedBrowser) {
    await sharedBrowser.close().catch(() => {});
    sharedBrowser = null;
  }
}
