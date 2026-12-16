import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireAuthenticatedSession } from "@/lib/auth/session";
import { decideApproval } from "@/lib/policy/policy-engine";
import { writeAuditLogInSupabase } from "@/lib/persistence/supabase-repository";
import { readStore } from "@/lib/runtime/store";

const decideSchema = z.object({
  approvalId: z.string(),
  decision: z.enum(["approved", "denied"])
});

export async function GET() {
  try {
    const session = await requireAuthenticatedSession();
    if (!session.isDevFallback) {
      const { data, error } = await session.supabase
        .from("approval_requests")
        .select("*")
        .eq("workspace_id", session.workspaceId)
        .order("created_at", { ascending: false });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ backend: "supabase_postgres", approvals: data ?? [] });
    }

    const store = readStore();
    return NextResponse.json({
      backend: "local_dev_json_fallback",
      approvals: store.approvals.filter((a) => a.workspaceId === session.workspaceId)
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load approvals" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthenticatedSession(["owner", "reviewer"]);
    const body = await req.json();
    const parsed = decideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid approval decision" }, { status: 400 });
    }

    if (!session.isDevFallback) {
      const { data, error } = await session.supabase
        .from("approval_requests")
        .update({
          status: parsed.data.decision,
          decided_by: session.userId,
          decided_at: new Date().toISOString()
        })
        .eq("id", parsed.data.approvalId)
        .eq("workspace_id", session.workspaceId)
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      await writeAuditLogInSupabase(session.supabase, session.tenant, {
        action: `approval_${parsed.data.decision}`,
        resourceType: "approval_request",
        resourceId: parsed.data.approvalId
      });
      return NextResponse.json({ approval: data });
    }

    const updated = decideApproval(session.tenant, parsed.data.approvalId, parsed.data.decision);
    return NextResponse.json({ approval: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Approval failed" },
      { status: 500 }
    );
  }
}
