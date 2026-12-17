import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireAuthenticatedSession } from "@/lib/auth/session";
import {
  dispatchToIsolatedContainer,
  isContainerRunning,
  provisionIsolatedContainer,
  terminateIsolatedContainer
} from "@/lib/computer/container-orchestrator";
import {
  dispatchToCloudComputerRuntime,
  executeComputerAction,
  interruptAndTakeOver,
  PLATFORM_ADAPTERS,
  returnControl,
  startComputerSession,
  terminateComputerSession
} from "@/lib/computer/session-manager";
import { readStore } from "@/lib/runtime/store";

const computerActionSchema = z.object({
  op: z.enum(["start", "action", "takeover", "return_control", "terminate", "pause", "resume"]),
  target: z.enum(["cloud_computer", "browser", "local_windows"]).optional(),
  transportMode: z.enum(["webrtc_live", "sampled_frames_fallback"]).optional(),
  voiceEnabled: z.boolean().optional(),
  sessionId: z.string().optional(),
  reason: z.string().optional(),
  action: z.any().optional()
});

export async function GET() {
  try {
    const auth = await requireAuthenticatedSession();
    if (!auth.isDevFallback) {
      // Mark expired sessions in Supabase cleanly
      await auth.supabase
        .from("computer_sessions")
        .update({ status: "expired", ended_at: new Date().toISOString() })
        .eq("workspace_id", auth.workspaceId)
        .in("status", ["active", "paused", "user_takeover"])
        .lt("expires_at", new Date().toISOString());

      const { data, error } = await auth.supabase
        .from("computer_sessions")
        .select("*")
        .eq("workspace_id", auth.workspaceId)
        .order("started_at", { ascending: false });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({
        backend: "supabase_postgres",
        sessions: data ?? [],
        adapters: PLATFORM_ADAPTERS
      });
    }

    const store = readStore();
    return NextResponse.json({
      backend: "local_dev_json_fallback",
      sessions: store.computerSessions.filter((s) => s.workspaceId === auth.workspaceId),
      adapters: PLATFORM_ADAPTERS
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Computer list failed" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireAuthenticatedSession(["owner", "editor"]);
    const body = await req.json();
    const parsed = computerActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid computer session request" }, { status: 400 });
    }
    const d = parsed.data;

    if (
      d.target === "cloud_computer" &&
      typeof (globalThis as { WebSocketPair?: unknown }).WebSocketPair !== "undefined" &&
      !process.env.KOLLITE_BACKEND_URL
    ) {
      return NextResponse.json(
        {
          error:
            "Spirit Cloud Computer container runtime is not connected (Hosted Persistent Backend not yet provisioned).",
          code: "hosted_backend_unavailable"
        },
        { status: 503 }
      );
    }

    if (!auth.isDevFallback) {
      if (d.op === "start") {
        const target = d.target ?? "browser";
        let containerMeta: {
          container_id?: string;
          vnc_port?: number;
          control_port?: number;
          cpu_limit?: string;
          memory_limit_mb?: number;
          expires_at?: string;
        } = {};

        if (target === "cloud_computer") {
          const info = await provisionIsolatedContainer(auth.tenant, auth.supabase);
          containerMeta = {
            container_id: info.containerId,
            vnc_port: info.vncPort,
            control_port: info.controlPort,
            cpu_limit: info.cpuLimit,
            memory_limit_mb: info.memoryLimitMb,
            expires_at: info.expiresAt
          };
        }

        const { data: sbSession, error } = await auth.supabase
          .from("computer_sessions")
          .insert({
            workspace_id: auth.workspaceId,
            user_id: auth.userId,
            target,
            transport_mode: d.transportMode ?? "webrtc_live",
            status: "active",
            voice_enabled: d.voiceEnabled ?? false,
            ...containerMeta
          })
          .select("*")
          .single();

        if (error) {
          if (containerMeta.container_id) {
            await terminateIsolatedContainer(containerMeta.container_id);
          }
          return NextResponse.json({ error: error.message }, { status: 500 });
        }
        return NextResponse.json({ session: sbSession });
      }

      if (!d.sessionId) {
        return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
      }

      const { data: existing, error: fetchErr } = await auth.supabase
        .from("computer_sessions")
        .select("*")
        .eq("id", d.sessionId)
        .eq("workspace_id", auth.workspaceId)
        .single();

      if (fetchErr || !existing) {
        return NextResponse.json({ error: "Computer session not found" }, { status: 404 });
      }
      if (existing.user_id !== auth.userId && auth.role !== "owner") {
        return NextResponse.json({ error: "Forbidden: session belongs to another user" }, { status: 403 });
      }

      if (
        d.op === "takeover" ||
        d.op === "return_control" ||
        d.op === "terminate" ||
        d.op === "pause" ||
        d.op === "resume"
      ) {
        const nextStatus =
          d.op === "takeover"
            ? "user_takeover"
            : d.op === "pause"
            ? "paused"
            : d.op === "return_control" || d.op === "resume"
            ? "active"
            : "terminated";

        if (d.op === "terminate" && existing.container_id) {
          await terminateIsolatedContainer(existing.container_id);
        }

        const { data: updated, error } = await auth.supabase
          .from("computer_sessions")
          .update({
            status: nextStatus,
            last_activity_at: new Date().toISOString(),
            ...(d.op === "terminate" ? { ended_at: new Date().toISOString() } : {})
          })
          .eq("id", d.sessionId)
          .eq("workspace_id", auth.workspaceId)
          .select("*")
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
        return NextResponse.json({ session: updated });
      }

      if (d.op === "action" && d.action) {
        if (existing.status === "user_takeover" || existing.status === "paused" || existing.status === "terminated" || existing.status === "orphaned") {
          return NextResponse.json({
            executed: false,
            session: existing,
            reason: `Blocked by session state (${existing.status})`
          });
        }
        if (existing.target === "cloud_computer") {
          if (!existing.container_id || !existing.control_port) {
            return NextResponse.json({ executed: false, session: existing, reason: "Missing isolated container" }, { status: 500 });
          }
          const alive = await isContainerRunning(existing.container_id);
          if (!alive) {
            await auth.supabase
              .from("computer_sessions")
              .update({ status: "orphaned", ended_at: new Date().toISOString() })
              .eq("id", d.sessionId);
            return NextResponse.json(
              { executed: false, reason: "Container orphaned; start a new session" },
              { status: 410 }
            );
          }
          const dispatch = await dispatchToIsolatedContainer(
            existing.control_port,
            existing.container_id,
            d.action
          );
          if (!dispatch.ok) {
            return NextResponse.json(
              { executed: false, session: existing, reason: dispatch.error },
              { status: 502 }
            );
          }
        }
        await auth.supabase
          .from("computer_sessions")
          .update({ last_activity_at: new Date().toISOString() })
          .eq("id", d.sessionId);
        return NextResponse.json({ executed: true, session: existing });
      }

      return NextResponse.json({ error: "Unsupported operation" }, { status: 400 });
    }

    // Local dev fallback
    if (d.op === "start") {
      const session = startComputerSession(auth.tenant, {
        target: d.target ?? "browser",
        transportMode: d.transportMode ?? "webrtc_live",
        voiceEnabled: d.voiceEnabled ?? false
      });
      return NextResponse.json({ session });
    }
    if (!d.sessionId) return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
    if (d.op === "takeover") return NextResponse.json({ session: interruptAndTakeOver(auth.tenant, d.sessionId, d.reason) });
    if (d.op === "return_control" || d.op === "resume") return NextResponse.json({ session: returnControl(auth.tenant, d.sessionId) });
    if (d.op === "terminate") return NextResponse.json({ session: terminateComputerSession(auth.tenant, d.sessionId) });
    if (d.op === "action" && d.action) {
      const result = executeComputerAction(auth.tenant, d.sessionId, d.action);
      if (result.executed && result.session.target === "cloud_computer") {
        const dispatch = await dispatchToCloudComputerRuntime(d.action);
        if (!dispatch.ok) {
          return NextResponse.json({ ...result, executed: false, reason: dispatch.error }, { status: 502 });
        }
      }
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "Unsupported operation" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Computer operation failed" },
      { status: 500 }
    );
  }
}
