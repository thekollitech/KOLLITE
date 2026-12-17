"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  ArrowUpRight,
  AtSign,
  Bell,
  Bot,
  Code2,
  CreditCard,
  Gauge,
  HardDrive,
  HeartHandshake,
  KeyRound,
  Keyboard,
  Mic,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  User,
  UserCheck,
  Users
} from "lucide-react";
import { MascotPersonalizationPanel } from "@/components/mascots/mascot-personalization";
import { BeansMascot, SpiritMascot } from "@/components/mascots/mascot-provider";
import { GlassCard } from "@/components/ui/glass-panel";
import { StatusIndicator } from "@/components/ui/status-badge";
import { cn } from "@/lib/utils";

type SettingsSectionId =
  | "Security and login"
  | "Account"
  | "Parental controls"
  | "Trusted contact"
  | "Safety & wellbeing"
  | "Usage"
  | "Billing"
  | "General"
  | "Appearance"
  | "Notifications"
  | "Voice"
  | "Personalization"
  | "Pets"
  | "Keyboard"
  | "Archived chats"
  | "KOLLITE storage"
  | "Data controls"
  | "Plugins"
  | "Passwords"
  | "Code Review";

interface SettingsItem {
  id: SettingsSectionId;
  icon: React.ComponentType<{ className?: string }>;
}

interface SettingsGroup {
  title: string;
  items: SettingsItem[];
}

const SETTINGS_GROUPS: SettingsGroup[] = [
  {
    title: "Account",
    items: [
      { id: "Security and login", icon: Users },
      { id: "Account", icon: User },
      { id: "Parental controls", icon: Shield },
      { id: "Trusted contact", icon: UserCheck },
      { id: "Safety & wellbeing", icon: HeartHandshake },
      { id: "Usage", icon: Gauge },
      { id: "Billing", icon: CreditCard }
    ]
  },
  {
    title: "App",
    items: [
      { id: "General", icon: Settings },
      { id: "Appearance", icon: Sun },
      { id: "Notifications", icon: Bell },
      { id: "Voice", icon: Mic },
      { id: "Personalization", icon: SlidersHorizontal },
      { id: "Pets", icon: Bot },
      { id: "Keyboard", icon: Keyboard }
    ]
  },
  {
    title: "Data & Privacy",
    items: [
      { id: "Archived chats", icon: Archive },
      { id: "KOLLITE storage", icon: HardDrive },
      { id: "Data controls", icon: ShieldCheck }
    ]
  },
  {
    title: "Integrations",
    items: [
      { id: "Plugins", icon: AtSign },
      { id: "Passwords", icon: KeyRound }
    ]
  },
  {
    title: "Coding",
    items: [{ id: "Code Review", icon: Code2 }]
  }
];

const ALL_IDS = new Set<string>(SETTINGS_GROUPS.flatMap((g) => g.items.map((i) => i.id)));

function ToggleRow({
  title,
  description,
  defaultChecked = true
}: {
  title: string;
  description: string;
  defaultChecked?: boolean;
}) {
  const [enabled, setEnabled] = React.useState(defaultChecked);
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4">
      <div>
        <p className="text-sm font-semibold text-charja-navy">{title}</p>
        <p className="mt-0.5 text-xs text-charja-slate">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={() => setEnabled((v) => !v)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
          enabled ? "bg-charja-teal" : "bg-charja-edge"
        )}
      >
        <span
          className={cn(
            "inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform",
            enabled ? "translate-x-6" : "translate-x-1"
          )}
        />
      </button>
    </div>
  );
}

export function ControlView() {
  const searchParams = useSearchParams();
  const paramTab = searchParams.get("tab");
  const initialTab: SettingsSectionId =
    paramTab && ALL_IDS.has(paramTab) ? (paramTab as SettingsSectionId) : "Appearance";

  const [active, setActive] = React.useState<SettingsSectionId>(initialTab);
  const [query, setQuery] = React.useState("");
  const [authUser, setAuthUser] = React.useState<{ email: string } | null>(null);

  React.useEffect(() => {
    if (paramTab && ALL_IDS.has(paramTab)) {
      setActive(paramTab as SettingsSectionId);
    }
  }, [paramTab]);

  React.useEffect(() => {
    let mounted = true;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { email?: string } | null) => {
        if (mounted && data?.email) setAuthUser({ email: data.email });
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredGroups = SETTINGS_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) =>
      normalizedQuery ? item.id.toLowerCase().includes(normalizedQuery) : true
    )
  })).filter((g) => g.items.length > 0);

  return (
    <div className="mx-auto max-w-5xl py-2">
      <div className="grid gap-6 md:grid-cols-[260px_1fr]">
        {/* Left Settings Sidebar */}
        <GlassCard className="h-fit space-y-4 rounded-[20px] p-3.5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-[10px] px-2 py-1.5 text-xs font-medium text-charja-slate transition-colors hover:bg-charja-mist hover:text-charja-navy"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to app
          </Link>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charja-slate" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search settings"
              className="h-9 w-full rounded-full border border-charja-divider bg-charja-paper pl-8 pr-3 text-xs text-charja-ink placeholder:text-charja-slate focus:border-charja-teal focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <p className="px-2 text-[11px] font-medium text-charja-slate">Profile</p>
            <Link
              href={authUser ? "/control?tab=Account" : "/login"}
              onClick={() => {
                if (authUser) setActive("Account");
              }}
              className="flex items-center justify-between rounded-[12px] px-2 py-2 text-xs font-semibold text-charja-navy transition-colors hover:bg-charja-mist"
            >
              <span className="flex items-center gap-2.5 truncate">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-charja-teal/20 text-[11px] font-semibold text-charja-teal">
                  {authUser ? authUser.email[0]?.toUpperCase() : <User className="h-3.5 w-3.5" />}
                </span>
                <span className="truncate">
                  {authUser ? authUser.email.split("@")[0] : "KOLLITE ID"}
                </span>
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-charja-slate" />
            </Link>
          </div>

          <div className="space-y-4">
            {filteredGroups.map((group) => (
              <div key={group.title} className="space-y-1">
                <p className="px-2 text-[11px] font-medium text-charja-slate">{group.title}</p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isSelected = active === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActive(item.id)}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-xs font-medium transition-colors",
                          isSelected
                            ? "bg-charja-mist font-semibold text-charja-navy"
                            : "text-charja-ink/80 hover:bg-charja-paper hover:text-charja-navy"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isSelected ? "text-charja-teal" : "text-charja-slate"
                          )}
                        />
                        <span>{item.id}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Right Settings Detail Area */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-charja-white">{active}</h1>
              <p className="mt-0.5 text-sm text-charja-white/75">
                Manage your KOLLITE account, preferences, and privacy controls.
              </p>
            </div>
            <Link
              href="/control/plans"
              className="rounded-[10px] border border-charja-divider bg-charja-white/85 px-3.5 py-1.5 text-xs font-medium text-charja-ink shadow-glass-sm hover:bg-charja-mist"
            >
              Plans & pricing →
            </Link>
          </div>

          {(active === "Appearance" || active === "Personalization" || active === "Pets") && (
            <MascotPersonalizationPanel />
          )}

          {active === "Pets" && (
            <GlassCard className="flex flex-wrap items-center justify-between gap-4 rounded-[18px] p-5">
              <div className="flex items-center gap-4">
                <BeansMascot size={48} className="h-12 w-12 object-contain" />
                <SpiritMascot size={48} className="h-12 w-12 object-contain" />
                <div>
                  <p className="text-sm font-semibold text-charja-navy">
                    Beans & Spirit Companions
                  </p>
                  <p className="text-xs text-charja-slate">
                    Your selected companions appear across Beans, Spirit Computer, and the floating desktop overlay.
                  </p>
                </div>
              </div>
              <Link
                href="/computer"
                className="rounded-[10px] bg-charja-teal px-3 py-1.5 text-xs font-semibold text-white hover:bg-charja-teal/90"
              >
                Open Spirit
              </Link>
            </GlassCard>
          )}

          {active === "Account" && (
            <GlassCard className="divide-y divide-charja-divider rounded-[18px] p-0">
              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <div>
                  <p className="text-sm font-semibold text-charja-navy">KOLLITE ID</p>
                  <p className="mt-0.5 text-xs text-charja-slate">
                    {authUser ? authUser.email : "Not signed in"}
                  </p>
                </div>
                <Link
                  href="/login"
                  className="rounded-[10px] border border-charja-divider bg-charja-paper px-3 py-1.5 text-xs font-medium text-charja-navy hover:bg-charja-mist"
                >
                  {authUser ? "Switch account" : "Sign in"}
                </Link>
              </div>
              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <div>
                  <p className="text-sm font-semibold text-charja-navy">Current plan</p>
                  <p className="mt-0.5 text-xs text-charja-slate">Free tier</p>
                </div>
                <Link
                  href="/control/plans"
                  className="inline-flex items-center gap-1 rounded-[10px] bg-charja-teal px-3 py-1.5 text-xs font-semibold text-white hover:bg-charja-teal/90"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Upgrade plan
                </Link>
              </div>
            </GlassCard>
          )}

          {active === "Security and login" && (
            <GlassCard className="divide-y divide-charja-divider rounded-[18px] p-0">
              <ToggleRow
                title="Email verification required"
                description="Require verified KOLLITE ID email before workspace sign-in."
                defaultChecked
              />
              <ToggleRow
                title="Google sign-in"
                description="Allow signing in with your linked Google account."
                defaultChecked
              />
            </GlassCard>
          )}

          {(active === "Parental controls" ||
            active === "Trusted contact" ||
            active === "Safety & wellbeing") && (
            <GlassCard className="divide-y divide-charja-divider rounded-[18px] p-0">
              <ToggleRow
                title="Action approval gates"
                description="Pause and ask for confirmation before publishing, sending, or purchases."
                defaultChecked
              />
              <ToggleRow
                title="Safe browsing & content filters"
                description="Apply workspace safety guardrails across chat, Beans, and Spirit."
                defaultChecked
              />
            </GlassCard>
          )}

          {active === "Usage" && (
            <GlassCard className="space-y-4 rounded-[18px] p-5">
              {[
                { label: "Conversational AI", pct: 58 },
                { label: "Beans", pct: 76 },
                { label: "Browser & Spirit", pct: 42 },
                { label: "Studio", pct: 30 }
              ].map((bar) => (
                <div key={bar.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium text-charja-navy">
                    <span>{bar.label}</span>
                    <span>{bar.pct}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-charja-mist">
                    <div className="h-full rounded-full bg-charja-teal" style={{ width: `${bar.pct}%` }} />
                  </div>
                </div>
              ))}
            </GlassCard>
          )}

          {active === "Billing" && (
            <GlassCard className="flex items-center justify-between gap-4 rounded-[18px] p-5">
              <div>
                <p className="text-sm font-semibold text-charja-navy">Billing & Subscription</p>
                <p className="mt-0.5 text-xs text-charja-slate">
                  You are currently on the Free plan. Upgrade anytime for higher limits.
                </p>
              </div>
              <Link
                href="/control/plans"
                className="rounded-[10px] bg-charja-teal px-3.5 py-2 text-xs font-semibold text-white hover:bg-charja-teal/90"
              >
                View plans
              </Link>
            </GlassCard>
          )}

          {active === "General" && (
            <GlassCard className="divide-y divide-charja-divider rounded-[18px] p-0">
              <ToggleRow
                title="Stream responses"
                description="Display AI responses progressively as they are generated."
                defaultChecked
              />
              <ToggleRow
                title="Keep Spirit companion visible"
                description="Show the floating Spirit companion across KOLLITE screens."
                defaultChecked
              />
            </GlassCard>
          )}

          {active === "Notifications" && (
            <GlassCard className="divide-y divide-charja-divider rounded-[18px] p-0">
              <ToggleRow
                title="Task completion alerts"
                description="Notify when a Bean finishes a background task."
                defaultChecked
              />
              <ToggleRow
                title="Approval requests"
                description="Alert immediately when an external action needs your review."
                defaultChecked
              />
            </GlassCard>
          )}

          {active === "Voice" && (
            <GlassCard className="divide-y divide-charja-divider rounded-[18px] p-0">
              <ToggleRow
                title="Voice input"
                description="Enable microphone dictation inside the KOLLITE chat composer."
                defaultChecked
              />
              <ToggleRow
                title="Spoken replies"
                description="Read responses aloud during active voice sessions."
                defaultChecked={false}
              />
            </GlassCard>
          )}

          {active === "Keyboard" && (
            <GlassCard className="divide-y divide-charja-divider rounded-[18px] p-0">
              {[
                { label: "Quick Search", keys: "⌘ / Ctrl + K" },
                { label: "Send message", keys: "Enter" },
                { label: "New line in composer", keys: "Shift + Enter" },
                { label: "Close dialogs", keys: "Esc" }
              ].map((s) => (
                <div key={s.label} className="flex items-center justify-between px-5 py-3.5 text-xs">
                  <span className="font-medium text-charja-navy">{s.label}</span>
                  <kbd className="rounded-[8px] border border-charja-divider bg-charja-paper px-2.5 py-1 font-mono text-[11px] text-charja-slate">
                    {s.keys}
                  </kbd>
                </div>
              ))}
            </GlassCard>
          )}

          {(active === "Archived chats" ||
            active === "KOLLITE storage" ||
            active === "Data controls") && (
            <GlassCard className="divide-y divide-charja-divider rounded-[18px] p-0">
              <ToggleRow
                title="Persistent workspace memory"
                description="Save important preferences and context across sessions."
                defaultChecked
              />
              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <div>
                  <p className="text-sm font-semibold text-charja-navy">Approval & privacy gates</p>
                  <p className="mt-0.5 text-xs text-charja-slate">
                    External actions require explicit user confirmation.
                  </p>
                </div>
                <StatusIndicator label="Required" tone="teal" />
              </div>
            </GlassCard>
          )}

          {(active === "Plugins" || active === "Passwords" || active === "Code Review") && (
            <GlassCard className="flex items-center justify-between gap-4 rounded-[18px] p-5">
              <div>
                <p className="text-sm font-semibold text-charja-navy">{active}</p>
                <p className="mt-0.5 text-xs text-charja-slate">
                  {active === "Plugins"
                    ? "Manage connected tools and integrations in Connect."
                    : active === "Passwords"
                    ? "Update your KOLLITE ID credentials and authentication methods."
                    : "Configure automated repository and code review workflows in Studio."}
                </p>
              </div>
              <Link
                href={
                  active === "Plugins"
                    ? "/connect"
                    : active === "Passwords"
                    ? "/login"
                    : "/studio"
                }
                className="rounded-[10px] border border-charja-divider bg-charja-paper px-3 py-1.5 text-xs font-medium text-charja-navy hover:bg-charja-mist"
              >
                Open
              </Link>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
}
