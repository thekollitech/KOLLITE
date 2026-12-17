import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ensureUserWorkspace } from "@/lib/persistence/supabase-repository";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const oauthError = searchParams.get("error_description") ?? searchParams.get("error");
  const next = searchParams.get("next") ?? "/";

  if (oauthError) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(oauthError)}`
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/login?error=Auth+service+unavailable`);
  }

  if (tokenHash && type) {
    const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) {
      const msg = error.message.toLowerCase();
      const status = msg.includes("expired")
        ? "expired"
        : msg.includes("already")
        ? "already_verified"
        : "invalid";
      return NextResponse.redirect(`${origin}/verify-email?status=${status}`);
    }
    if (data.user) {
      await ensureUserWorkspace(supabase, data.user.id).catch(() => {});
    }
    return NextResponse.redirect(`${origin}/verify-email?status=verified`);
  }

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent(error?.message ?? "OAuth sign-in failed")}`
      );
    }
    await ensureUserWorkspace(supabase, data.user.id).catch(() => {});
    return NextResponse.redirect(`${origin}${next.startsWith("/") ? next : "/"}`);
  }

  return NextResponse.redirect(`${origin}/verify-email?status=invalid`);
}
