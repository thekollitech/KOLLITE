import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireAuthenticatedSession } from "@/lib/auth/session";
import {
  cancelTaskWithPropagation,
  createAndPlanTask,
  delegateParallelSubtasks,
  replanTask,
  runDueSchedules
} from "@/lib/execution/engine";
import {
  createTaskInSupabase,
  listTasksFromBackend,
  updateTaskStateInSupabase
} from "@/lib/persistence/supabase-repository";
import { readStore } from "@/lib/runtime/store";

const workActionSchema = z.object({
  action: z
    .enum(["create", "delegate_parallel", "replan", "cancel", "run_due_schedules"])
    .default("create"),
  objective: z.string().optional(),
  agentId: z.string().optional(),
  taskId: z.string().optional(),
  subtasks: z.array(z.object({ objective: z.string(), agentId: z.string().optional() })).optional(),
  newInformation: z.string().optional(),
  newSteps: z.array(z.string()).optional(),
  requiresExternalSideEffect: z.boolean().optional(),
  externalDestination: z.string().optional()
});

export async function GET() {
  try {
    const session = await requireAuthenticatedSession();
    if (!session.isDevFallback) {
      const [{ tasks }, { data: usageRecords }] = await Promise.all([
        listTasksFromBackend(session.tenant, session.supabase),
        session.supabase
          .from("usage_records")
          .select("*")
          .eq("workspace_id", session.workspaceId)
          .order("created_at", { ascending: false })
          .limit(50)
      ]);
      return NextResponse.json({
        backend: "supabase_postgres",
        tasks,
        usageRecords: usageRecords ?? []
      });
    }

    const store = readStore();
    return NextResponse.json({
      backend: "local_dev_json_fallback",
      tasks: store.tasks.filter((t) => t.workspaceId === session.workspaceId),
      usageRecords: store.usageRecords.filter((u) => u.workspaceId === session.workspaceId)
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load work" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthenticatedSession(["owner", "editor"]);
    const body = await req.json();
    const parsed = workActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid work action" }, { status: 400 });
    }

    const d = parsed.data;
    if (!session.isDevFallback) {
      if (d.action === "create") {
        const task = await createTaskInSupabase(session.supabase, session.tenant, {
          objective: d.objective ?? "New workspace task",
          agentId: d.agentId
        });
        return NextResponse.json({ task });
      }
      if (d.action === "cancel" && d.taskId) {
        const task = await updateTaskStateInSupabase(session.supabase, session.tenant, d.taskId, {
          status: "cancelled"
        });
        return NextResponse.json({ cancelled: [task] });
      }
      if (d.action === "delegate_parallel" && d.taskId && d.subtasks) {
        const children = await Promise.all(
          d.subtasks.map((sub) =>
            createTaskInSupabase(session.supabase, session.tenant, {
              objective: sub.objective,
              agentId: sub.agentId,
              parentTaskId: d.taskId
            })
          )
        );
        return NextResponse.json({ children });
      }
      if (d.action === "replan" && d.taskId && d.newSteps) {
        const { data, error } = await session.supabase
          .from("tasks")
          .update({
            status: "running",
            execution_plan: d.newSteps.map((title, idx) => ({
              stepIndex: idx,
              title,
              status: idx === 0 ? "running" : "pending"
            }))
          })
          .eq("id", d.taskId)
          .eq("workspace_id", session.workspaceId)
          .select("*")
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
        return NextResponse.json({ task: data });
      }
      return NextResponse.json({ error: "Unsupported Supabase work action" }, { status: 400 });
    }

    if (d.action === "create") {
      const task = await createAndPlanTask(session.tenant, {
        objective: d.objective ?? "New workspace task",
        agentId: d.agentId,
        requiresExternalSideEffect: d.requiresExternalSideEffect,
        externalDestination: d.externalDestination
      });
      return NextResponse.json({ task });
    }

    if (d.action === "delegate_parallel" && d.taskId && d.subtasks) {
      const out = await delegateParallelSubtasks(session.tenant, d.taskId, d.subtasks);
      return NextResponse.json(out);
    }

    if (d.action === "replan" && d.taskId && d.newInformation && d.newSteps) {
      const task = replanTask(session.tenant, d.taskId, d.newInformation, d.newSteps);
      return NextResponse.json({ task });
    }

    if (d.action === "cancel" && d.taskId) {
      const cancelled = cancelTaskWithPropagation(session.tenant, d.taskId);
      return NextResponse.json({ cancelled });
    }

    if (d.action === "run_due_schedules") {
      const spawned = await runDueSchedules(session.tenant);
      return NextResponse.json({ spawned });
    }

    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Work action failed" },
      { status: 500 }
    );
  }
}
