import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireAuthenticatedSession } from "@/lib/auth/session";

const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2).max(80)
});

export async function GET() {
  try {
    const session = await requireAuthenticatedSession();
    const { data, error } = await session.supabase
      .from("workspaces")
      .select("id, name, owner_user_id, created_at")
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({
      activeWorkspaceId: session.workspaceId,
      role: session.role,
      workspaces: data ?? []
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to list workspaces" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthenticatedSession(["owner", "editor"]);
    const body = await req.json();
    const parsed = createWorkspaceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid workspace name" }, { status: 400 });
    }

    const { data: ws, error: wsErr } = await session.supabase
      .from("workspaces")
      .insert({ name: parsed.data.name, owner_user_id: session.userId })
      .select("*")
      .single();

    if (wsErr || !ws) {
      return NextResponse.json({ error: wsErr?.message ?? "Create failed" }, { status: 500 });
    }

    const { error: memErr } = await session.supabase
      .from("workspace_members")
      .insert({ workspace_id: ws.id, user_id: session.userId, role: "owner" });

    if (memErr) {
      return NextResponse.json({ error: memErr.message }, { status: 500 });
    }

    const res = NextResponse.json({ workspace: ws });
    res.cookies.set("kollite_workspace_id", ws.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/"
    });
    return res;
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Failed to create workspace" }, { status: 500 });
  }
}
