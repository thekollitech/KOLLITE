"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, User } from "lucide-react";
import {
  SETTINGS_CATEGORIES,
  type SettingsSectionId
} from "@/components/settings/settings-data";
import { GlassSearch, GlassSurface } from "@/components/ui/liquid-glass";
import { cn } from "@/lib/utils";

export function SettingsNavigation({
  activeId,
  onSelect,
  query,
  onQueryChange,
  username
}: {
  activeId: SettingsSectionId | null;
  onSelect: (id: SettingsSectionId) => void;
  query: string;
  onQueryChange: (q: string) => void;
  username: string;
}) {
  const q = query.trim().toLowerCase();

  const filteredCategories = SETTINGS_CATEGORIES.map((category) => ({
    ...category,
    items: category.items.filter((item) =>
      q
        ? item.label.toLowerCase().includes(q) || category.title.toLowerCase().includes(q)
        : true
    )
  })).filter((c) => c.items.length > 0);

  const showProfile =
    !q || "profile".includes(q) || "user profile".includes(q) || username.toLowerCase().includes(q);

  return (
    <GlassSurface className="flex max-h-[calc(100vh-10.5rem)] flex-col p-3.5">
      <Link
        href="/"
        className="glass-item mb-2.5 inline-flex w-fit items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-charja-white/90"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to app
      </Link>

      <GlassSearch
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="Search"
        aria-label="Search settings"
        wrapperClassName="mb-3"
      />

      <div className="glass-scroll flex-1 space-y-4 overflow-y-auto pr-1">
        {showProfile && (
          <div className="space-y-1">
            <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-charja-white/55">
              Profile
            </p>
            <button
              type="button"
              onClick={() => onSelect("Profile")}
              className={cn(
                "glass-item flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-charja-white",
                activeId === "Profile" && "active-item"
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/45 bg-charja-teal/30 text-[11px] font-semibold text-charja-white">
                  {username !== "KOLLITE ID" ? (
                    username[0]?.toUpperCase()
                  ) : (
                    <User className="h-3.5 w-3.5" />
                  )}
                </span>
                <span className="truncate">{username}</span>
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-charja-white/60" />
            </button>
          </div>
        )}

        {filteredCategories.map((category) => (
          <div key={category.title} className="space-y-1">
            <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-charja-white/55">
              {category.title}
            </p>
            <div className="space-y-0.5">
              {category.items.map((item) => {
                const Icon = item.icon;
                const isSelected = activeId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelect(item.id)}
                    className={cn(
                      "glass-item flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-charja-white/95",
                      isSelected && "active-item"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isSelected ? "text-charja-teal" : "text-charja-white/75"
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {!showProfile && filteredCategories.length === 0 && (
          <p className="py-8 text-center text-xs text-charja-white/60">
            No settings match &ldquo;{query}&rdquo;
          </p>
        )}
      </div>
    </GlassSurface>
  );
}
