"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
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
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Authentication failed");
        return;
      }
      if (mode === "register" && !json.sessionActive) {
        setInfo("Account created. Please check your email to confirm, then sign in.");
        setMode("login");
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
    <div className="min-h-screen flex items-center justify-center bg-[#0F294A] px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-white/10 backdrop-blur-xl p-8 shadow-2xl text-white">
        <div className="flex items-center gap-3 mb-6">
          <Image src="/icon.png" alt="KOLLITE" width={36} height={36} className="rounded-lg" />
          <div>
            <h1 className="text-xl font-semibold tracking-tight">KOLLITE</h1>
            <p className="text-xs text-slate-300">Your intelligence. Your way.</p>
          </div>
        </div>

        <div className="flex gap-2 mb-6 p-1 rounded-xl bg-white/5 border border-white/10">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`flex-1 py-2 text-sm rounded-lg transition ${
              mode === "login" ? "bg-[#0D9488] text-white font-medium" : "text-slate-300"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`flex-1 py-2 text-sm rounded-lg transition ${
              mode === "register" ? "bg-[#0D9488] text-white font-medium" : "text-slate-300"
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="block text-xs text-slate-300 mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Avery Patel"
                className="w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#0D9488]"
              />
            </div>
          )}
          <div>
            <label className="block text-xs text-slate-300 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@thekolli.com"
              className="w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#0D9488]"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#0D9488]"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 py-2 text-xs text-red-200">
              {error}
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
            {loading ? "Please wait..." : mode === "login" ? "Sign In to KOLLITE" : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
