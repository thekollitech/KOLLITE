"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ALL_SETTING_ITEMS,
  findSettingMeta,
  type SettingsSectionId
} from "@/components/settings/settings-data";
import { SettingsNavigation } from "@/components/settings/settings-navigation";
import {
  SettingsPanelContent,
  type SettingsUser
} from "@/components/settings/settings-panels";
import { GlassModal, GlassSurface } from "@/components/ui/liquid-glass";

const FEATURED_SHORTCUTS: SettingsSectionId[] = [
  "Appearance",
  "Security and login",
  "Personalization",
  "Pets",
  "Usage",
  "KOLLITE storage",
  "Plugins",
  "Code Review"
];

export function SettingsShell() {
  const searchParams = useSearchParams();
  const paramTab = searchParams.get("tab");

  const [history, setHistory] = React.useState<SettingsSectionId[]>(() => {
    const matched = findSettingMeta(paramTab);
    return matched ? [matched.id] : [];
  });
  const [query, setQuery] = React.useState("");
  const [authUser, setAuthUser] = React.useState<SettingsUser | null>(null);

  React.useEffect(() => {
    const matched = findSettingMeta(paramTab);
    if (matched) {
      setHistory((prev) =>
        prev[prev.length - 1] === matched.id ? prev : [...prev, matched.id]
      );
    }
  }, [paramTab]);

  React.useEffect(() => {
    let mounted = true;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: SettingsUser | null) => {
        if (mounted && data?.email) setAuthUser(data);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const currentId = history[history.length - 1] ?? null;
  const currentMeta = currentId
    ? ALL_SETTING_ITEMS.find((item) => item.id === currentId)
    : undefined;

  const openSetting = (id: SettingsSectionId) => {
    setHistory((prev) => (prev[prev.length - 1] === id ? prev : [...prev, id]));
  };

  const goBack = () => {
    setHistory((prev) => prev.slice(0, -1));
  };

  const closeModal = () => {
    setHistory([]);
  };

  const username = authUser ? authUser.email.split("@")[0] ?? "KOLLITE ID" : "KOLLITE ID";

  return (
    <div className="mx-auto max-w-5xl py-2">
      <div className="grid gap-5 md:grid-cols-[276px_1fr]">
        <SettingsNavigation
          activeId={currentId}
          onSelect={openSetting}
          query={query}
          onQueryChange={setQuery}
          username={username}
        />

        <GlassSurface className="flex flex-col justify-between p-6">
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-charja-white">
                  Settings
                </h1>
                <p className="mt-1 text-sm text-charja-white/75">
                  Select any category on the left to open its floating Liquid Glass control panel.
                </p>
              </div>
              <Link
                href="/control/plans"
                className="glass-pill rounded-full px-4 py-2 text-xs font-medium text-charja-white"
              >
                Plans & pricing →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURED_SHORTCUTS.map((id) => {
                const meta = ALL_SETTING_ITEMS.find((item) => item.id === id);
                if (!meta) return null;
                const Icon = meta.icon;
                return (
                  <button
                    key={meta.id}
                    type="button"
                    onClick={() => openSetting(meta.id)}
                    className="glass-pill flex flex-col items-start gap-2 rounded-2xl p-4 text-left"
                  >
                    <Icon className="h-5 w-5 text-charja-teal" />
                    <span className="text-sm font-semibold text-charja-white">{meta.label}</span>
                    <span className="line-clamp-2 text-[11px] text-charja-white/65">
                      {meta.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-4 text-xs text-charja-white/65">
            <span>
              {authUser
                ? `Signed in as ${authUser.email}`
                : "Browsing in guest mode · Sign in to sync workspace preferences"}
            </span>
            <Link href="/login" className="text-charja-teal hover:underline">
              {authUser ? "Switch KOLLITE ID" : "Sign in with KOLLITE ID"}
            </Link>
          </div>
        </GlassSurface>
      </div>

      {/* Centered Floating Liquid Glass Panel */}
      <GlassModal
        open={Boolean(currentId && currentMeta)}
        onClose={closeModal}
        onBack={goBack}
        canGoBack={history.length > 0}
        title={currentMeta?.label ?? "Settings"}
        subtitle={currentMeta?.subtitle}
        icon={
          currentMeta ? <currentMeta.icon className="h-5 w-5 text-charja-teal" /> : undefined
        }
      >
        {currentId && (
          <SettingsPanelContent
            sectionId={currentId}
            authUser={authUser}
            onNavigate={openSetting}
          />
        )}
      </GlassModal>
    </div>
  );
}
