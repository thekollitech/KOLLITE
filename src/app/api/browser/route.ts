import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireAuthenticatedSession } from "@/lib/auth/session";
import {
  actInPlaywrightSession,
  closePlaywrightSession,
  launchPlaywrightSession,
  listBrowserSessions,
  navigatePlaywrightSession,
  takeoverPlaywrightSession
} from "@/lib/browser/playwright-service";

const browserReqSchema = z.object({
  op: z.enum(["launch", "navigate", "act", "takeover", "close"]),
  sessionId: z.string().optional(),
  url: z.string().url().optional(),
  action: z.any().optional()
});

export async function GET() {
  try {
    const auth = await requireAuthenticatedSession();
    const sb = auth.isDevFallback ? undefined : auth.supabase;
    const browserSessions = await listBrowserSessions(auth.tenant, sb);
    return NextResponse.json({
      backend: auth.isDevFallback ? "local_dev_json_fallback" : "supabase_postgres",
      sessions: browserSessions
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to list browser sessions" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    if (
      typeof (globalThis as { WebSocketPair?: unknown }).WebSocketPair !== "undefined" &&
      !process.env.KOLLITE_BACKEND_URL
    ) {
      return NextResponse.json(
        {
          error:
            "Isolated Playwright browser service is not connected (Hosted Persistent Backend not yet provisioned).",
          code: "hosted_backend_unavailable"
        },
        { status: 503 }
      );
    }
    const auth = await requireAuthenticatedSession(["owner", "editor"]);
    const body = await req.json();
    const parsed = browserReqSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid browser request" }, { status: 400 });
    }
    const d = parsed.data;
    const sb = auth.isDevFallback ? undefined : auth.supabase;

    if (d.op === "launch") {
      const session = await launchPlaywrightSession(auth.tenant, d.url, { supabase: sb });
      return NextResponse.json({ session });
    }

    if (!d.sessionId) {
      return NextResponse.json({ error: "sessionId required" }, { status: 400 });
    }

    if (d.op === "navigate" && d.url) {
      const session = await navigatePlaywrightSession(auth.tenant, d.sessionId, d.url, sb);
      return NextResponse.json({ session });
    }

    if (d.op === "act" && d.action) {
      const result = await actInPlaywrightSession(auth.tenant, d.sessionId, d.action, sb);
      return NextResponse.json(result);
    }

    if (d.op === "takeover") {
      const session = await takeoverPlaywrightSession(auth.tenant, d.sessionId, sb);
      return NextResponse.json({ session });
    }

    if (d.op === "close") {
      const session = await closePlaywrightSession(auth.tenant, d.sessionId, sb);
      return NextResponse.json({ session });
    }

    return NextResponse.json({ error: "Unsupported operation" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Browser error" },
      { status: 500 }
    );
  }
}
