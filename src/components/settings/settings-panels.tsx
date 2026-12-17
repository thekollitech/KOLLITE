"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ExternalLink, RotateCcw, Sparkles, Trash2, User } from "lucide-react";
import { MascotPersonalizationPanel } from "@/components/mascots/mascot-personalization";
import { BeansMascot, SpiritMascot, useMascots } from "@/components/mascots/mascot-provider";
import type { SettingsSectionId } from "@/components/settings/settings-data";
import {
  GlassButton,
  GlassSearch,
  GlassSection,
  GlassToggle
} from "@/components/ui/liquid-glass";

export interface SettingsUser {
  userId: string;
  email: string;
  workspaceId: string;
  role: string;
  isDevFallback?: boolean;
}

interface LocalPrefs {
  safeMode: boolean;
  voiceLock: boolean;
  dailyLimitHours: number;
  trustedEmail: string;
  breakReminders: boolean;
  windDownDim: boolean;
  wellbeingCheckins: boolean;
  language: string;
  timezone: string;
  streamResponses: boolean;
  reducedMotion: boolean;
  emailNotifs: boolean;
  inAppNotifs: boolean;
  taskAlerts: boolean;
  beanAlerts: boolean;
  approvalAlerts: boolean;
  voiceName: string;
  voiceSpeed: number;
  handsFree: boolean;
  spokenReplies: boolean;
  memoryEnabled: boolean;
  customInstructions: string;
  responseStyle: string;
  showBeansInChat: boolean;
  showSpiritCompanion: boolean;
  improveModel: boolean;
  autoReviewPrs: boolean;
  reviewStrictness: string;
}

const DEFAULT_PREFS: LocalPrefs = {
  safeMode: true,
  voiceLock: false,
  dailyLimitHours: 3,
  trustedEmail: "",
  breakReminders: true,
  windDownDim: false,
  wellbeingCheckins: true,
  language: "English (US)",
  timezone: "Asia/Kolkata",
  streamResponses: true,
  reducedMotion: false,
  emailNotifs: true,
  inAppNotifs: true,
  taskAlerts: true,
  beanAlerts: true,
  approvalAlerts: true,
  voiceName: "Nova",
  voiceSpeed: 1.0,
  handsFree: false,
  spokenReplies: false,
  memoryEnabled: true,
  customInstructions: "",
  responseStyle: "Balanced",
  showBeansInChat: true,
  showSpiritCompanion: true,
  improveModel: false,
  autoReviewPrs: true,
  reviewStrictness: "Standard"
};

function useLocalPrefs() {
  const [prefs, setPrefs] = React.useState<LocalPrefs>(DEFAULT_PREFS);
  const [savedNotice, setSavedNotice] = React.useState<string | null>(null);

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem("kollite-settings-prefs");
      if (raw) {
        setPrefs((prev) => ({ ...prev, ...(JSON.parse(raw) as Partial<LocalPrefs>) }));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const update = <K extends keyof LocalPrefs>(key: K, value: LocalPrefs[K], label?: string) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      try {
        window.localStorage.setItem("kollite-settings-prefs", JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
    if (label) {
      setSavedNotice(label);
      setTimeout(() => setSavedNotice(null), 1800);
    }
  };

  return { prefs, update, savedNotice };
}

export function SettingsPanelContent({
  sectionId,
  authUser,
  onNavigate
}: {
  sectionId: SettingsSectionId;
  authUser: SettingsUser | null;
  onNavigate: (id: SettingsSectionId) => void;
}) {
  const router = useRouter();
  const { prefs, update, savedNotice } = useLocalPrefs();
  const { resetDefaults } = useMascots();

  const [displayName, setDisplayName] = React.useState(
    authUser ? authUser.email.split("@")[0] ?? "KOLLITE User" : "Guest"
  );
  const [deleteConfirm, setDeleteConfirm] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [archivedQuery, setArchivedQuery] = React.useState("");
  const [archivedChats, setArchivedChats] = React.useState([
    { id: "c1", title: "Liquid Glass UI Transformation", date: "Today" },
    { id: "c2", title: "Weekly Operations Brief", date: "Yesterday" }
  ]);
  const [memoryCount, setMemoryCount] = React.useState<number | null>(null);
  const [workCount, setWorkCount] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (authUser?.email) {
      setDisplayName(authUser.email.split("@")[0] ?? "KOLLITE User");
    }
  }, [authUser?.email]);

  React.useEffect(() => {
    if (sectionId === "Usage" || sectionId === "KOLLITE storage" || sectionId === "Data controls") {
      fetch("/api/memory")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { items?: unknown[] } | null) => {
          if (Array.isArray(d?.items)) setMemoryCount(d.items.length);
        })
        .catch(() => {});
      fetch("/api/work")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { tasks?: unknown[] } | null) => {
          if (Array.isArray(d?.tasks)) setWorkCount(d.tasks.length);
        })
        .catch(() => {});
    }
  }, [sectionId]);

  const username = authUser ? authUser.email.split("@")[0] ?? "kollite" : "guest";

  const flash = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 2400);
  };

  return (
    <div className="space-y-4">
      {(savedNotice || statusMessage) && (
        <div className="flex items-center gap-2 rounded-2xl border border-charja-teal/50 bg-charja-teal/20 px-3.5 py-2 text-xs font-medium text-charja-white">
          <Check className="h-3.5 w-3.5 text-charja-teal" />
          <span>{statusMessage ?? savedNotice}</span>
        </div>
      )}

      {sectionId === "Profile" && (
        <>
          <GlassSection title="KOLLITE Profile" description="Identity shown across your workspace">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/50 bg-charja-teal/35 text-lg font-semibold text-charja-white">
                {authUser ? username[0]?.toUpperCase() : <User className="h-6 w-6" />}
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="truncate text-base font-semibold text-charja-white">{displayName}</p>
                <p className="truncate text-xs text-charja-white/70">@{username}</p>
                <p className="truncate text-xs text-charja-white/60">
                  {authUser ? authUser.email : "Not signed in to KOLLITE ID"}
                </p>
              </div>
              <Link
                href={authUser ? "/control?tab=Account" : "/login"}
                onClick={(e) => {
                  if (authUser) {
                    e.preventDefault();
                    onNavigate("Account");
                  }
                }}
                className="glass-pill rounded-full px-3.5 py-1.5 text-xs font-medium text-charja-white"
              >
                {authUser ? "Manage Account" : "Sign in"}
              </Link>
            </div>
          </GlassSection>

          <GlassSection title="Profile Details">
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-charja-white/70">Display name</label>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-sm text-charja-white"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-charja-white/70">KOLLITE ID</label>
                  <input
                    readOnly
                    value={authUser?.userId ?? "Guest session"}
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-xs text-charja-white/75"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-charja-white/70">Workspace Role</label>
                  <input
                    readOnly
                    value={authUser?.role ?? "Viewer"}
                    className="glass-input w-full rounded-xl px-3.5 py-2 text-xs text-charja-white/75"
                  />
                </div>
              </div>
              <GlassButton
                variant="primary"
                onClick={() => flash("Display name updated for this browser")}
              >
                Save profile
              </GlassButton>
            </div>
          </GlassSection>
        </>
      )}

      {sectionId === "Security and login" && (
        <>
          <GlassSection title="Authentication Status">
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-white/12 pb-2.5">
                <span className="text-charja-white/80">Email verification</span>
                <span className="rounded-full border border-charja-teal/50 bg-charja-teal/25 px-2.5 py-0.5 font-medium text-charja-white">
                  {authUser ? "Authenticated" : "Sign in required"}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-white/12 pb-2.5">
                <span className="text-charja-white/80">Google Sign-In</span>
                <Link href="/login" className="text-charja-teal hover:underline">
                  Configure on Login
                </Link>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-charja-white/80">Current session</span>
                <span className="text-charja-white/65">
                  {authUser ? `Workspace ${authUser.workspaceId.slice(0, 8)}...` : "Guest"}
                </span>
              </div>
            </div>
          </GlassSection>

          <GlassSection title="Session & Password Controls">
            <div className="flex flex-wrap gap-2">
              {authUser && (
                <GlassButton
                  onClick={async () => {
                    const res = await fetch("/api/auth/resend", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ email: authUser.email })
                    });
                    flash(res.ok ? "Verification email requested" : "Requires SMTP configuration in Supabase");
                  }}
                >
                  Resend verification email
                </GlassButton>
              )}
              <GlassButton
                variant="danger"
                onClick={async () => {
                  await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
                  router.push("/login");
                }}
              >
                Sign out current session
              </GlassButton>
            </div>
          </GlassSection>
        </>
      )}

      {sectionId === "Account" && (
        <>
          <GlassSection title="Account Identity">
            <div className="space-y-2 text-xs">
              <div className="flex justify-between border-b border-white/12 pb-2">
                <span className="text-charja-white/70">Email</span>
                <span className="font-medium text-charja-white">
                  {authUser?.email ?? "Not signed in"}
                </span>
              </div>
              <div className="flex justify-between border-b border-white/12 pb-2">
                <span className="text-charja-white/70">Connected providers</span>
                <span className="font-medium text-charja-white">KOLLITE ID · Google</span>
              </div>
              <div className="flex justify-between">
                <span className="text-charja-white/70">Plan tier</span>
                <span className="font-medium text-charja-teal">Free</span>
              </div>
            </div>
          </GlassSection>

          <GlassSection
            title="Account Deletion"
            description="Permanent account removal requires confirmation and server-side verification."
          >
            {!deleteConfirm ? (
              <GlassButton variant="danger" onClick={() => setDeleteConfirm(true)}>
                <Trash2 className="h-3.5 w-3.5" />
                Request account deletion
              </GlassButton>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <GlassButton
                  variant="danger"
                  onClick={() => {
                    setDeleteConfirm(false);
                    flash("Deletion request requires verified KOLLITE ID support confirmation");
                  }}
                >
                  Confirm request
                </GlassButton>
                <GlassButton onClick={() => setDeleteConfirm(false)}>Cancel</GlassButton>
              </div>
            )}
          </GlassSection>
        </>
      )}

      {sectionId === "Parental controls" && (
        <GlassSection title="Family & Safety Safeguards">
          <GlassToggle
            label="Safe content filter"
            description="Apply strict workspace safety guardrails across chat and Beans"
            checked={prefs.safeMode}
            onChange={(v) => update("safeMode", v, "Parental filter updated")}
          />
          <GlassToggle
            label="Restrict voice sessions"
            description="Require explicit confirmation before starting live voice input"
            checked={prefs.voiceLock}
            onChange={(v) => update("voiceLock", v, "Voice restriction updated")}
          />
          <div className="pt-3">
            <div className="mb-1.5 flex justify-between text-xs text-charja-white/80">
              <span>Daily screen limit</span>
              <span>{prefs.dailyLimitHours} hrs</span>
            </div>
            <input
              type="range"
              min={1}
              max={8}
              step={0.5}
              value={prefs.dailyLimitHours}
              onChange={(e) => update("dailyLimitHours", Number(e.target.value))}
              className="w-full accent-charja-teal"
            />
          </div>
        </GlassSection>
      )}

      {sectionId === "Trusted contact" && (
        <GlassSection
          title="Trusted Recovery Contact"
          description="Designate a trusted email for account recovery assistance."
        >
          <div className="space-y-3">
            <input
              type="email"
              value={prefs.trustedEmail}
              onChange={(e) => update("trustedEmail", e.target.value)}
              placeholder="trusted@example.com"
              className="glass-input w-full rounded-xl px-3.5 py-2 text-sm text-charja-white"
            />
            <div className="flex items-center justify-between text-xs text-charja-white/70">
              <span>Status: {prefs.trustedEmail ? "Saved locally (invite pending SMTP)" : "Not configured"}</span>
              <GlassButton
                variant="primary"
                onClick={() => update("trustedEmail", prefs.trustedEmail, "Trusted contact saved")}
              >
                Save contact
              </GlassButton>
            </div>
          </div>
        </GlassSection>
      )}

      {sectionId === "Safety & wellbeing" && (
        <GlassSection title="Wellbeing & Approval Controls">
          <GlassToggle
            label="Break reminders"
            description="Gentle reminder during extended sessions"
            checked={prefs.breakReminders}
            onChange={(v) => update("breakReminders", v, "Wellbeing preference saved")}
          />
          <GlassToggle
            label="Wind-down dimming"
            description="Soften glass brightness late at night"
            checked={prefs.windDownDim}
            onChange={(v) => update("windDownDim", v, "Dimming preference saved")}
          />
          <GlassToggle
            label="Sensitive action approval gates"
            description="Always pause and request confirmation before external side effects"
            checked={prefs.wellbeingCheckins}
            onChange={(v) => update("wellbeingCheckins", v, "Approval guardrail saved")}
          />
        </GlassSection>
      )}

      {sectionId === "Usage" && (
        <>
          <GlassSection title="Workspace Usage Overview">
            <div className="space-y-3 text-xs">
              <div>
                <div className="mb-1 flex justify-between text-charja-white/85">
                  <span>Saved memories</span>
                  <span>{memoryCount !== null ? `${memoryCount} items` : "Sign in to view"}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-charja-teal"
                    style={{ width: `${Math.min(100, (memoryCount ?? 3) * 8)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="mb-1 flex justify-between text-charja-white/85">
                  <span>Delegated tasks</span>
                  <span>{workCount !== null ? `${workCount} tasks` : "Sign in to view"}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-sky-400"
                    style={{ width: `${Math.min(100, (workCount ?? 4) * 10)}%` }}
                  />
                </div>
              </div>
            </div>
          </GlassSection>
          <div className="flex justify-end">
            <Link
              href="/control/plans"
              className="inline-flex items-center gap-1.5 rounded-full bg-charja-teal px-4 py-2 text-xs font-semibold text-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              View subscription limits
            </Link>
          </div>
        </>
      )}

      {sectionId === "Billing" && (
        <GlassSection title="Subscription & Plan">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-charja-white">Free Plan</p>
              <p className="mt-0.5 text-xs text-charja-white/70">
                No active billing method required on the Free tier.
              </p>
            </div>
            <Link
              href="/control/plans"
              className="inline-flex items-center gap-1.5 rounded-full bg-charja-teal px-4 py-2 text-xs font-semibold text-white"
            >
              Upgrade plan
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </GlassSection>
      )}

      {sectionId === "General" && (
        <GlassSection title="Application Preferences">
          <div className="grid gap-3 pb-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-charja-white/70">Language</label>
              <select
                value={prefs.language}
                onChange={(e) => update("language", e.target.value, "Language updated")}
                className="glass-input w-full rounded-xl px-3 py-2 text-xs text-charja-white"
              >
                <option className="text-slate-900">English (US)</option>
                <option className="text-slate-900">English (India)</option>
                <option className="text-slate-900">English (UK)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-charja-white/70">Time zone</label>
              <select
                value={prefs.timezone}
                onChange={(e) => update("timezone", e.target.value, "Time zone updated")}
                className="glass-input w-full rounded-xl px-3 py-2 text-xs text-charja-white"
              >
                <option className="text-slate-900">Asia/Kolkata</option>
                <option className="text-slate-900">UTC</option>
                <option className="text-slate-900">America/New_York</option>
              </select>
            </div>
          </div>
          <GlassToggle
            label="Stream AI responses"
            description="Display KOLLITE replies progressively"
            checked={prefs.streamResponses}
            onChange={(v) => update("streamResponses", v, "Streaming updated")}
          />
          <GlassToggle
            label="Reduced motion"
            description="Minimize spring and floating animations"
            checked={prefs.reducedMotion}
            onChange={(v) => update("reducedMotion", v, "Accessibility preference updated")}
          />
        </GlassSection>
      )}

      {sectionId === "Appearance" && <MascotPersonalizationPanel />}

      {sectionId === "Notifications" && (
        <GlassSection title="Notification Preferences">
          <GlassToggle
            label="Email notifications"
            description="Receive important security and task digests by email"
            checked={prefs.emailNotifs}
            onChange={(v) => update("emailNotifs", v, "Notification preference saved")}
          />
          <GlassToggle
            label="In-app notifications"
            description="Show live alerts inside KOLLITE"
            checked={prefs.inAppNotifs}
            onChange={(v) => update("inAppNotifs", v, "Notification preference saved")}
          />
          <GlassToggle
            label="Task completion alerts"
            description="Notify when delegated work completes"
            checked={prefs.taskAlerts}
            onChange={(v) => update("taskAlerts", v, "Notification preference saved")}
          />
          <GlassToggle
            label="Bean notifications"
            description="Updates from persistent Beans companions"
            checked={prefs.beanAlerts}
            onChange={(v) => update("beanAlerts", v, "Notification preference saved")}
          />
          <GlassToggle
            label="Approval notifications"
            description="Alert immediately when an external action needs approval"
            checked={prefs.approvalAlerts}
            onChange={(v) => update("approvalAlerts", v, "Notification preference saved")}
          />
        </GlassSection>
      )}

      {sectionId === "Voice" && (
        <GlassSection title="Voice & Dictation">
          <div className="space-y-3 pb-2">
            <div>
              <label className="mb-1 block text-xs text-charja-white/70">Voice profile</label>
              <select
                value={prefs.voiceName}
                onChange={(e) => update("voiceName", e.target.value, "Voice updated")}
                className="glass-input w-full rounded-xl px-3 py-2 text-xs text-charja-white"
              >
                <option className="text-slate-900">Nova</option>
                <option className="text-slate-900">Alloy</option>
                <option className="text-slate-900">Echo</option>
              </select>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs text-charja-white/80">
                <span>Speaking speed</span>
                <span>{prefs.voiceSpeed.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.5}
                step={0.1}
                value={prefs.voiceSpeed}
                onChange={(e) => update("voiceSpeed", Number(e.target.value))}
                className="w-full accent-charja-teal"
              />
            </div>
          </div>
          <GlassToggle
            label="Hands-free dictation"
            description="Keep microphone ready for follow-up turns"
            checked={prefs.handsFree}
            onChange={(v) => update("handsFree", v, "Voice mode updated")}
          />
          <GlassToggle
            label="Spoken replies"
            description="Read replies aloud automatically when voice is active"
            checked={prefs.spokenReplies}
            onChange={(v) => update("spokenReplies", v, "Spoken replies updated")}
          />
        </GlassSection>
      )}

      {sectionId === "Personalization" && (
        <>
          <GlassSection title="Custom Instructions & Style">
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-charja-white/70">Response style</label>
                <div className="flex flex-wrap gap-2">
                  {["Concise", "Balanced", "Detailed"].map((s) => (
                    <GlassButton
                      key={s}
                      active={prefs.responseStyle === s}
                      onClick={() => update("responseStyle", s, `Style set to ${s}`)}
                    >
                      {s}
                    </GlassButton>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-charja-white/70">
                  Custom instructions for KOLLITE
                </label>
                <textarea
                  rows={3}
                  value={prefs.customInstructions}
                  onChange={(e) => update("customInstructions", e.target.value)}
                  placeholder="Tell KOLLITE how you prefer answers formatted..."
                  className="glass-input w-full rounded-xl p-3 text-xs text-charja-white"
                />
              </div>
              <GlassButton
                variant="primary"
                onClick={() => update("customInstructions", prefs.customInstructions, "Personalization saved")}
              >
                Save instructions
              </GlassButton>
            </div>
          </GlassSection>
          <MascotPersonalizationPanel />
        </>
      )}

      {sectionId === "Pets" && (
        <>
          <GlassSection title="Beans & Spirit Companions">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-3">
              <div className="flex items-center gap-3">
                <BeansMascot size={48} className="h-12 w-12 object-contain" />
                <SpiritMascot size={48} className="h-12 w-12 object-contain" />
                <div>
                  <p className="text-sm font-semibold text-charja-white">Active Companions</p>
                  <p className="text-xs text-charja-white/70">
                    Customize Beans & Spirit colors independently below.
                  </p>
                </div>
              </div>
              <GlassButton
                onClick={() => {
                  resetDefaults();
                  flash("Companions reset to default colors");
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset defaults
              </GlassButton>
            </div>
            <GlassToggle
              label="Show floating Spirit companion"
              description="Keep Spirit accessible in the bottom-right corner"
              checked={prefs.showSpiritCompanion}
              onChange={(v) => update("showSpiritCompanion", v, "Spirit visibility saved")}
            />
            <GlassToggle
              label="Show Beans selector in Chat"
              description="Allow switching Beans directly from the composer"
              checked={prefs.showBeansInChat}
              onChange={(v) => update("showBeansInChat", v, "Beans visibility saved")}
            />
          </GlassSection>
          <MascotPersonalizationPanel />
        </>
      )}

      {sectionId === "Keyboard" && (
        <GlassSection title="Keyboard Shortcuts">
          <div className="space-y-2 text-xs">
            {[
              { label: "Open Quick Search", keys: "⌘ / Ctrl + K" },
              { label: "Send message", keys: "Enter" },
              { label: "New line in composer", keys: "Shift + Enter" },
              { label: "Close centered glass modal", keys: "Esc" }
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between border-b border-white/12 py-2 last:border-b-0"
              >
                <span className="text-charja-white/90">{item.label}</span>
                <kbd className="rounded-lg border border-white/25 bg-white/12 px-2.5 py-1 font-mono text-[11px] text-charja-white">
                  {item.keys}
                </kbd>
              </div>
            ))}
          </div>
        </GlassSection>
      )}

      {sectionId === "Archived chats" && (
        <GlassSection title="Archived Conversations">
          <GlassSearch
            value={archivedQuery}
            onChange={(e) => setArchivedQuery(e.target.value)}
            placeholder="Search archived chats..."
            wrapperClassName="mb-3"
          />
          <div className="space-y-2">
            {archivedChats
              .filter((c) => c.title.toLowerCase().includes(archivedQuery.toLowerCase()))
              .map((chat) => (
                <div
                  key={chat.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/8 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-charja-white">{chat.title}</p>
                    <p className="text-[11px] text-charja-white/60">{chat.date}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <GlassButton onClick={() => flash(`Restored "${chat.title}"`)}>
                      Restore
                    </GlassButton>
                    <GlassButton
                      variant="danger"
                      onClick={() => {
                        setArchivedChats((prev) => prev.filter((x) => x.id !== chat.id));
                        flash(`Deleted "${chat.title}"`);
                      }}
                    >
                      Delete
                    </GlassButton>
                  </div>
                </div>
              ))}
            {archivedChats.length === 0 && (
              <p className="py-4 text-center text-xs text-charja-white/60">No archived chats.</p>
            )}
          </div>
        </GlassSection>
      )}

      {sectionId === "KOLLITE storage" && (
        <GlassSection title="Workspace Storage Overview">
          <div className="space-y-3 text-xs">
            <div className="flex justify-between text-charja-white/85">
              <span>Memory & Preferences</span>
              <span>{memoryCount !== null ? `${memoryCount} records` : "Active"}</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
              <div className="h-full w-[18%] rounded-full bg-gradient-to-r from-cyan-400 to-teal-400" />
            </div>
            <div className="flex justify-between text-charja-white/65">
              <span>Local browser cache</span>
              <GlassButton
                onClick={() => {
                  window.localStorage.removeItem("kollite-settings-prefs");
                  flash("Local settings cache cleared");
                }}
              >
                Clear browser cache
              </GlassButton>
            </div>
          </div>
        </GlassSection>
      )}

      {sectionId === "Data controls" && (
        <GlassSection title="Privacy & Data Controls">
          <GlassToggle
            label="Retain workspace memory"
            description="Store user-approved memories across sessions"
            checked={prefs.memoryEnabled}
            onChange={(v) => update("memoryEnabled", v, "Memory retention updated")}
          />
          <GlassToggle
            label="Diagnostic feedback"
            description="Allow anonymized quality metrics"
            checked={prefs.improveModel}
            onChange={(v) => update("improveModel", v, "Telemetry preference updated")}
          />
          <div className="flex flex-wrap gap-2 pt-3">
            <GlassButton
              onClick={() => {
                const blob = new Blob([JSON.stringify({ prefs, exportedAt: new Date().toISOString() }, null, 2)], {
                  type: "application/json"
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "kollite-preferences-export.json";
                a.click();
                URL.revokeObjectURL(url);
                flash("Exported preferences JSON");
              }}
            >
              Export preferences
            </GlassButton>
            <Link
              href="/memory"
              className="glass-pill rounded-full px-4 py-2 text-xs font-medium text-charja-white"
            >
              Manage Memory
            </Link>
          </div>
        </GlassSection>
      )}

      {sectionId === "Plugins" && (
        <GlassSection title="Connected Plugins & Integrations">
          <p className="mb-3 text-xs text-charja-white/75">
            Manage workspace connectors, permission scopes, and external tools in Connect.
          </p>
          <Link
            href="/connect"
            className="inline-flex items-center gap-1.5 rounded-full bg-charja-teal px-4 py-2 text-xs font-semibold text-white"
          >
            Open Connect
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </GlassSection>
      )}

      {sectionId === "Passwords" && (
        <GlassSection title="Credential & Vault Controls">
          <p className="mb-3 text-xs text-charja-white/75">
            Credentials and API secrets remain server-side only and are never exposed in the browser.
          </p>
          <Link
            href="/login"
            className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-charja-white"
          >
            Manage KOLLITE ID Sign-In
          </Link>
        </GlassSection>
      )}

      {sectionId === "Code Review" && (
        <GlassSection title="Studio & Code Review Preferences">
          <GlassToggle
            label="Automated diff checks"
            description="Run TypeScript and safety checks on Studio outputs"
            checked={prefs.autoReviewPrs}
            onChange={(v) => update("autoReviewPrs", v, "Code Review setting saved")}
          />
          <div className="flex items-center justify-between pt-3">
            <span className="text-xs text-charja-white/80">Review strictness</span>
            <div className="flex gap-1.5">
              {["Standard", "Strict"].map((mode) => (
                <GlassButton
                  key={mode}
                  active={prefs.reviewStrictness === mode}
                  onClick={() => update("reviewStrictness", mode, `Strictness: ${mode}`)}
                >
                  {mode}
                </GlassButton>
              ))}
            </div>
          </div>
          <div className="pt-3">
            <Link
              href="/studio"
              className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-charja-white"
            >
              Open Studio
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </GlassSection>
      )}
    </div>
  );
}
