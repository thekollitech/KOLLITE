import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ensureUserWorkspace } from "@/lib/auth/session";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(128)
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid login credentials format" }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: "Supabase auth not configured" }, { status: 503 });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password
    });

    if (error || !data.user || !data.session) {
      const msg = error?.message ?? "Invalid credentials";
      if (msg.toLowerCase().includes("email not confirmed")) {
        return NextResponse.json(
          { error: "Please verify your KOLLITE ID email before signing in.", code: "email_not_verified" },
          { status: 403 }
        );
      }
      return NextResponse.json({ error: msg }, { status: 401 });
    }

    const ws = await ensureUserWorkspace(supabase, data.user.id);
    const res = NextResponse.json({
      user: { id: data.user.id, email: data.user.email },
      workspaceId: ws.workspaceId,
      role: ws.role
    });
    res.cookies.set("kollite_workspace_id", ws.workspaceId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/"
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 500 }
    );
  }
}
