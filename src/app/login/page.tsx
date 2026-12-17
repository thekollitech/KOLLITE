"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ThemeToggleButton } from "@/components/theme/theme-switcher";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");

  const [mode, setMode] = React.useState<"login" | "register">("login");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [error, setError] = React.useState<string | null>(urlError);
  const [info, setInfo] = React.useState<string | null>(null);
  const [needsVerify, setNeedsVerify] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);

  async function handleGoogleSignIn() {
    setError(null);
    setGoogleLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setError("Supabase client is not configured.");
        setGoogleLoading(false);
        return;
      }
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`
        }
      });
      if (oauthErr) {
        setError(oauthErr.message);
        setGoogleLoading(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google Sign-In failed");
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setNeedsVerify(false);
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "login" ? { email, password } : { email, password, fullName }
        )
      });
      const json = (await res.json()) as {
        error?: string;
        code?: string;
        sessionActive?: boolean;
      };
      if (!res.ok) {
        setError(json.error ?? "Authentication failed");
        if (json.code === "email_not_verified") setNeedsVerify(true);
        return;
      }
      if (mode === "register" && !json.sessionActive) {
        router.push(`/verify-email?status=pending&email=${encodeURIComponent(email)}`);
        return;
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="charja-canvas min-h-screen flex items-center justify-center px-4 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggleButton />
      </div>
      <div className="w-full max-w-md rounded-2xl liquid-glass-dark p-8 shadow-2xl text-charja-white">
        <div className="flex items-center gap-3 mb-6">
          <Image src="/icon.png" alt="KOLLITE" width={36} height={36} className="rounded-lg" />
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-charja-white">KOLLITE ID</h1>
            <p className="text-xs text-charja-white/65">Your intelligence. Your way.</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={googleLoading}
          className="mb-5 flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-medium text-[#1E293B] shadow-sm transition hover:bg-[#F8FAFC] disabled:opacity-60"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
          </svg>
          <span>{googleLoading ? "Connecting to Google..." : "Continue with Google"}</span>
        </button>

        <div className="mb-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-charja-white/15" />
          <span className="text-[11px] uppercase tracking-wider text-charja-white/50">or</span>
          <div className="h-px flex-1 bg-charja-white/15" />
        </div>

        <div className="flex gap-2 mb-6 p-1 rounded-xl bg-charja-white/5 border border-charja-white/10">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`flex-1 py-2 text-sm rounded-lg transition ${
              mode === "login" ? "bg-[#0D9488] text-white font-medium" : "text-charja-white/75"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`flex-1 py-2 text-sm rounded-lg transition ${
              mode === "register" ? "bg-[#0D9488] text-white font-medium" : "text-charja-white/75"
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="block text-xs text-charja-white/70 mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Avery Patel"
                className="w-full rounded-xl border border-charja-white/15 bg-charja-white/10 px-3.5 py-2.5 text-sm text-charja-white placeholder:text-charja-white/50 focus:outline-none focus:border-[#0D9488]"
              />
            </div>
          )}
          <div>
            <label className="block text-xs text-charja-white/70 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@thekolli.com"
              className="w-full rounded-xl border border-charja-white/15 bg-charja-white/10 px-3.5 py-2.5 text-sm text-charja-white placeholder:text-charja-white/50 focus:outline-none focus:border-[#0D9488]"
            />
          </div>
          <div>
            <label className="block text-xs text-charja-white/70 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-charja-white/15 bg-charja-white/10 px-3.5 py-2.5 text-sm text-charja-white placeholder:text-charja-white/50 focus:outline-none focus:border-[#0D9488]"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 py-2 text-xs text-red-200">
              <p>{error}</p>
              {needsVerify && (
                <Link
                  href={`/verify-email?status=pending&email=${encodeURIComponent(email)}`}
                  className="mt-1 inline-block underline text-teal-200"
                >
                  Resend verification email →
                </Link>
              )}
            </div>
          )}
          {info && (
            <div className="rounded-xl border border-teal-400/40 bg-teal-500/15 px-3.5 py-2 text-xs text-teal-100">
              {info}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#0D9488] hover:bg-[#0f766e] disabled:opacity-50 py-2.5 text-sm font-medium text-white transition"
          >
            {loading ? "Please wait..." : mode === "login" ? "Sign In to KOLLITE" : "Create KOLLITE ID"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={<div className="charja-canvas min-h-screen" />}>
      <LoginFormInner />
    </React.Suspense>
  );
}
