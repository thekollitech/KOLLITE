import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ensureUserWorkspace } from "@/lib/auth/session";

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  fullName: z.string().trim().min(1).max(120).optional()
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid registration payload" }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: "Supabase auth not configured" }, { status: 503 });
    }

    const origin = new URL(req.url).origin;
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${origin}/auth/callback`,
        data: parsed.data.fullName ? { full_name: parsed.data.fullName } : undefined
      }
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message ?? "Registration failed" },
        { status: 400 }
      );
    }

    let workspaceId: string | undefined;
    if (data.session) {
      const ws = await ensureUserWorkspace(supabase, data.user.id);
      workspaceId = ws.workspaceId;
    }

    return NextResponse.json({
      user: { id: data.user.id, email: data.user.email },
      workspaceId,
      sessionActive: Boolean(data.session)
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}
