"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  LifeBuoy,
  LogOut,
  Settings,
  SlidersHorizontal,
  Sparkles,
  User
} from "lucide-react";
import { GlassModal, GlassPopover, GlassSearch, GlassSection } from "@/components/ui/liquid-glass";

export interface AccountMenuUser {
  email: string;
  userId?: string;
}

export function AccountMenu({
  open,
  onClose,
  authUser,
  onLoggedOut
}: {
  open: boolean;
  onClose: () => void;
  authUser: AccountMenuUser | null;
  onLoggedOut: () => void;
}) {
  const router = useRouter();
  const [helpOpen, setHelpOpen] = React.useState(false);
  const [helpQuery, setHelpQuery] = React.useState("");

  const username = authUser ? authUser.email.split("@")[0] ?? "KOLLITE ID" : "KOLLITE ID";
  const planLabel = authUser ? "Free" : "Sign in";

  const helpTopics = [
    {
      title: "KOLLITE ID & Verification",
      detail: "Sign in with email + password or Google, verify your email link, and manage active sessions."
    },
    {
      title: "Beans (Persistent Companions)",
      detail: "Configure Beans in Chat or the Beans workspace for ongoing tasks and memory."
    },
    {
      title: "Spirit (Digital Operator)",
      detail: "Open Spirit from the floating companion or Computer tab to inspect and supervise sessions."
    },
    {
      title: "Appearance & Liquid Glass",
      detail: "Switch between Light, Dark, and System themes and customize Beans & Spirit colors in Settings."
    }
  ].filter((t) =>
    helpQuery.trim()
      ? t.title.toLowerCase().includes(helpQuery.toLowerCase()) ||
        t.detail.toLowerCase().includes(helpQuery.toLowerCase())
      : true
  );

  return (
    <>
      <GlassPopover
        open={open}
        className="fixed bottom-20 left-1/2 z-40 w-[264px] -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0"
      >
        {/* Profile Header */}
        <Link
          href={authUser ? "/control?tab=Profile" : "/login"}
          onClick={onClose}
          className="glass-item flex items-center justify-between gap-2.5 rounded-2xl px-2.5 py-2.5"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/50 bg-charja-teal/35 text-xs font-semibold text-charja-white shadow-inner">
              {authUser ? username[0]?.toUpperCase() : <User className="h-4 w-4" />}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-charja-white">{username}</p>
              <p className="text-xs text-charja-white/65">{planLabel}</p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-charja-white/60" />
        </Link>

        <div className="my-1.5 h-px bg-white/15" />

        {/* Primary Menu Options */}
        <div className="space-y-0.5">
          <Link
            href="/control/plans"
            onClick={onClose}
            className="glass-item flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-charja-white"
          >
            <Sparkles className="h-4 w-4 text-charja-teal" />
            <span>Upgrade plan</span>
          </Link>

          <Link
            href="/control?tab=Personalization"
            onClick={onClose}
            className="glass-item flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-charja-white"
          >
            <SlidersHorizontal className="h-4 w-4 text-charja-white/80" />
            <span>Personalization</span>
          </Link>

          <Link
            href="/control?tab=Profile"
            onClick={onClose}
            className="glass-item flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-charja-white"
          >
            <User className="h-4 w-4 text-charja-white/80" />
            <span>Profile</span>
          </Link>

          <Link
            href="/control"
            onClick={onClose}
            className="glass-item flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-charja-white"
          >
            <Settings className="h-4 w-4 text-charja-white/80" />
            <span>Settings</span>
          </Link>
        </div>

        <div className="my-1.5 h-px bg-white/15" />

        {/* Secondary Options */}
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              setHelpOpen(true);
            }}
            className="glass-item flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13px] font-medium text-charja-white"
          >
            <span className="flex items-center gap-3">
              <LifeBuoy className="h-4 w-4 text-charja-white/80" />
              <span>Help</span>
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-charja-white/55" />
          </button>

          {authUser ? (
            <button
              type="button"
              onClick={async () => {
                onClose();
                await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
                onLoggedOut();
                router.push("/login");
              }}
              className="glass-item flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[13px] font-medium text-rose-200"
            >
              <LogOut className="h-4 w-4 text-rose-300" />
              <span>Log out</span>
            </button>
          ) : (
            <Link
              href="/login"
              onClick={onClose}
              className="glass-item flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-charja-white"
            >
              <LogOut className="h-4 w-4 text-charja-white/80" />
              <span>Log out / Sign in</span>
            </Link>
          )}
        </div>
      </GlassPopover>

      {/* Centered Help Liquid Glass Modal */}
      <GlassModal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="KOLLITE Help & Support"
        subtitle="Guides, keyboard shortcuts, and workspace assistance"
        icon={<LifeBuoy className="h-5 w-5 text-charja-teal" />}
      >
        <GlassSearch
          value={helpQuery}
          onChange={(e) => setHelpQuery(e.target.value)}
          placeholder="Search help resources..."
        />
        <div className="space-y-2.5">
          {helpTopics.map((topic) => (
            <GlassSection key={topic.title} title={topic.title}>
              <p className="text-xs leading-relaxed text-charja-white/75">{topic.detail}</p>
            </GlassSection>
          ))}
        </div>
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Link
            href="/control?tab=Keyboard"
            onClick={() => setHelpOpen(false)}
            className="glass-pill rounded-full px-4 py-2 text-xs font-medium text-charja-white"
          >
            Keyboard shortcuts
          </Link>
          <Link
            href="/control"
            onClick={() => setHelpOpen(false)}
            className="rounded-full bg-charja-teal px-4 py-2 text-xs font-semibold text-white"
          >
            Open Settings
          </Link>
        </div>
      </GlassModal>
    </>
  );
}
