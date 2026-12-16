import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireAuthenticatedSession } from "@/lib/auth/session";
import {
  createAgentSchedule,
  createPersistentAgent,
  createResponsibility
} from "@/lib/execution/engine";
import {
  createAgentInSupabase,
  listAgentsFromBackend
} from "@/lib/persistence/supabase-repository";
import { readStore } from "@/lib/runtime/store";

const createAgentSchema = z.object({
  action: z.enum(["create_agent", "create_responsibility", "create_schedule"]).default("create_agent"),
  name: z.string().trim().min(1).optional(),
  coreInstructions: z.string().trim().optional(),
  agentId: z.string().optional(),
  title: z.string().optional(),
  objective: z.string().optional(),
  scheduleType: z.enum(["once", "daily", "weekly", "cron", "conditional"]).optional(),
  instruction: z.string().optional()
});

export async function GET() {
  try {
    const session = await requireAuthenticatedSession();
    if (!session.isDevFallback) {
      const [{ agents }, { data: responsibilities }, { data: schedules }] = await Promise.all([
        listAgentsFromBackend(session.tenant, session.supabase),
        session.supabase
          .from("agent_responsibilities")
          .select("*")
          .eq("workspace_id", session.workspaceId),
        session.supabase
          .from("agent_schedules")
          .select("*")
          .eq("workspace_id", session.workspaceId)
      ]);
      return NextResponse.json({
        backend: "supabase_postgres",
        agents,
        responsibilities: responsibilities ?? [],
        schedules: schedules ?? []
      });
    }

    const store = readStore();
    return NextResponse.json({
      backend: "local_dev_json_fallback",
      agents: store.agents.filter((a) => a.workspaceId === session.workspaceId),
      responsibilities: store.responsibilities.filter((r) => r.workspaceId === session.workspaceId),
      schedules: store.schedules.filter((s) => s.workspaceId === session.workspaceId)
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load agents" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthenticatedSession(["owner", "editor"]);
    const body = await req.json();
    const parsed = createAgentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid agent payload" }, { status: 400 });
    }

    const d = parsed.data;
    if (!session.isDevFallback) {
      if (d.action === "create_agent") {
        const agent = await createAgentInSupabase(session.supabase, session.tenant, {
          name: d.name ?? "New KOLLITE Agent",
          coreInstructions: d.coreInstructions ?? "Assist workspace tasks safely."
        });
        return NextResponse.json({ agent });
      }
      if (d.action === "create_responsibility" && d.agentId) {
        const { data, error } = await session.supabase
          .from("agent_responsibilities")
          .insert({
            workspace_id: session.workspaceId,
            user_id: session.userId,
            agent_id: d.agentId,
            title: d.title ?? "Ongoing monitoring",
            objective: d.objective ?? "Monitor updates and summarize findings."
          })
          .select("*")
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
        return NextResponse.json({ responsibility: data });
      }
      if (d.action === "create_schedule" && d.agentId) {
        const { data, error } = await session.supabase
          .from("agent_schedules")
          .insert({
            workspace_id: session.workspaceId,
            user_id: session.userId,
            agent_id: d.agentId,
            schedule_type: d.scheduleType ?? "daily",
            payload: { instruction: d.instruction ?? "Run scheduled check" }
          })
          .select("*")
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
        return NextResponse.json({ schedule: data });
      }
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (d.action === "create_agent") {
      const agent = createPersistentAgent(session.tenant, {
        name: d.name ?? "New KOLLITE Agent",
        coreInstructions: d.coreInstructions ?? "Assist workspace tasks safely."
      });
      return NextResponse.json({ agent });
    }
    if (d.action === "create_responsibility" && d.agentId) {
      const responsibility = createResponsibility(session.tenant, {
        agentId: d.agentId,
        title: d.title ?? "Ongoing monitoring",
        objective: d.objective ?? "Monitor updates and summarize findings."
      });
      return NextResponse.json({ responsibility });
    }
    if (d.action === "create_schedule" && d.agentId) {
      const schedule = createAgentSchedule(session.tenant, {
        agentId: d.agentId,
        scheduleType: d.scheduleType ?? "daily",
        instruction: d.instruction ?? "Run scheduled check"
      });
      return NextResponse.json({ schedule });
    }
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed" },
      { status: 500 }
    );
  }
}
