"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, MailCheck, ShieldAlert, XCircle } from "lucide-react";
import { ThemeToggleButton } from "@/components/theme/theme-switcher";

type VerifyStatus =
  | "verifying"
  | "verified"
  | "expired"
  | "invalid"
  | "failed"
  | "already_verified"
  | "pending";

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const statusParam = (searchParams.get("status") as VerifyStatus | null) ?? "pending";
  const initialEmail = searchParams.get("email") ?? "";

  const [email, setEmail] = React.useState(initialEmail);
  const [resendMsg, setResendMsg] = React.useState<string | null>(null);
  const [resendErr, setResendErr] = React.useState<string | null>(null);
  const [sending, setSending] = React.useState(false);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    setResendMsg(null);
    setResendErr(null);
    setSending(true);
    try {
      const res = await fetch("/api/auth/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setResendErr(json.error ?? "Failed to resend verification email.");
      } else {
        setResendMsg(json.message ?? "Verification email sent. Check your inbox.");
      }
    } catch {
      setResendErr("Network error while resending verification email.");
    } finally {
      setSending(false);
    }
  };

  const config: Record<VerifyStatus, { title: string; body: string; icon: typeof MailCheck }> = {
    verifying: {
      title: "Verifying your KOLLITE ID",
      body: "Validating your verification token securely...",
      icon: Clock
    },
    verified: {
      title: "Email successfully verified",
      body: "Your KOLLITE ID is active and ready. You can now open KOLLITE.",
      icon: CheckCircle2
    },
    already_verified: {
      title: "Email already verified",
      body: "Your KOLLITE ID has already been confirmed. Sign in to continue.",
      icon: CheckCircle2
    },
    expired: {
      title: "Verification link expired",
      body: "This verification link has expired. Enter your email below to receive a fresh KOLLITE ID link.",
      icon: Clock
    },
    invalid: {
      title: "Invalid verification link",
      body: "This verification link is invalid or malformed. Request a new KOLLITE ID verification email below.",
      icon: ShieldAlert
    },
    failed: {
      title: "Verification failed",
      body: "We could not confirm your email address. Please request a new verification email.",
      icon: XCircle
    },
    pending: {
      title: "Verify your KOLLITE ID",
      body: "We sent a KOLLITE ID verification link to your email. Click the link in your inbox to activate your account.",
      icon: MailCheck
    }
  };

  const current = config[statusParam] ?? config.pending;
  const Icon = current.icon;

  return (
    <div className="charja-canvas relative flex min-h-screen items-center justify-center px-4">
      <div className="absolute right-4 top-4">
        <ThemeToggleButton />
      </div>
      <div className="liquid-glass-dark w-full max-w-md rounded-2xl p-8 text-charja-white shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <Image src="/icon.png" alt="KOLLITE" width={36} height={36} className="rounded-lg" />
          <div>
            <h1 className="text-lg font-semibold text-charja-white">KOLLITE ID</h1>
            <p className="text-xs text-charja-white/65">Email Verification</p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-charja-white/15 bg-charja-white/10 p-4">
          <Icon className="mt-0.5 h-5 w-5 shrink-0 text-charja-teal" />
          <div>
            <h2 className="text-sm font-semibold text-charja-white">{current.title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-charja-white/75">{current.body}</p>
          </div>
        </div>

        {(statusParam === "verified" || statusParam === "already_verified") ? (
          <div className="mt-5 flex gap-2">
            <Link
              href="/"
              className="flex-1 rounded-xl bg-charja-teal py-2.5 text-center text-sm font-medium text-white transition hover:bg-charja-teal/90"
            >
              Open KOLLITE
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-charja-white/20 bg-charja-white/10 px-4 py-2.5 text-sm font-medium text-charja-white"
            >
              Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleResend} className="mt-5 space-y-3">
            <label className="block text-xs text-charja-white/70">
              Resend KOLLITE ID verification email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@thekolli.com"
              className="w-full rounded-xl border border-charja-white/15 bg-charja-white/10 px-3.5 py-2.5 text-sm text-charja-white placeholder:text-charja-white/50 focus:border-charja-teal focus:outline-none"
            />
            {resendMsg && <p className="text-xs text-teal-300">{resendMsg}</p>}
            {resendErr && <p className="text-xs text-red-300">{resendErr}</p>}
            <button
              type="submit"
              disabled={sending}
              className="w-full rounded-xl bg-charja-teal py-2.5 text-sm font-medium text-white transition hover:bg-charja-teal/90 disabled:opacity-50"
            >
              {sending ? "Sending..." : "Resend Verification Email"}
            </button>
          </form>
        )}

        <div className="mt-5 text-center">
          <Link href="/login" className="text-xs text-charja-white/70 hover:text-charja-white">
            Back to KOLLITE ID Sign In →
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <React.Suspense fallback={<div className="charja-canvas min-h-screen" />}>
      <VerifyEmailInner />
    </React.Suspense>
  );
}
