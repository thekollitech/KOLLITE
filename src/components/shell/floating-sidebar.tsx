"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Bot,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Code2,
  Cpu,
  Database,
  FolderKanban,
  GitBranch,
  Globe,
  LogOut,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Search,
  Settings,
  Shield,
  Sparkles,
  SquarePen,
  Users,
  X
} from "lucide-react";
import { cn } from "@/lib/utils";

const PRIMARY_NAV = [
  { label: "KOLLITE AI", href: "/", icon: Sparkles },
  { label: "Agents", href: "/agents", icon: Bot },
  { label: "Work", href: "/work", icon: CheckSquare },
  { label: "Memory", href: "/memory", icon: Database },
  { label: "Projects", href: "/create", icon: FolderKanban }
];

const SECONDARY_NAV = [
  { label: "Browser", href: "/browser", icon: Globe },
  { label: "Computer", href: "/computer", icon: Cpu },
  { label: "Studio", href: "/studio", icon: Code2 },
  { label: "Flow", href: "/flow", icon: GitBranch },
  { label: "Create", href: "/create", icon: Sparkles },
  { label: "Connect", href: "/connect", icon: Plug }
];

const RECENT_CHATS = [
  { label: "Market research brief", href: "/ai" },
  { label: "Weekly reporting scope", href: "/work/mr-024" }
];

interface FloatingSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenSearch: () => void;
}

export function FloatingSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onOpenSearch
}: FloatingSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [recentOpen, setRecentOpen] = React.useState(false);
  const [profileOpen, setProfileOpen] = React.useState(false);

  const isSecondaryActive = SECONDARY_NAV.some((item) => pathname.startsWith(item.href));

  React.useEffect(() => {
    if (isSecondaryActive) setMoreOpen(true);
  }, [isSecondaryActive]);

  const handleNewChat = () => {
    onCloseMobile();
    router.push("/?new=1");
  };

  const renderSidebarContent = (isCompact: boolean) => (
    <div className="liquid-glass-dark flex h-full flex-col rounded-[22px] p-3 text-charja-white">
      {/* Brand + Collapse */}
      <div className="flex items-center justify-between gap-2 px-1.5 py-1">
        <Link
          href="/"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 overflow-hidden"
        >
          <Image
            src="/images/kollite-logo.png"
            alt="KOLLITE"
            width={26}
            height={26}
            className="h-6 w-6 shrink-0 object-contain"
          />
          {!isCompact && (
            <span className="truncate text-[14px] font-semibold tracking-tight text-charja-white">
              KOLLITE
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={isCompact ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden rounded-[10px] p-1.5 text-charja-white/70 transition-colors hover:bg-charja-white/10 hover:text-charja-white lg:inline-flex"
        >
          {isCompact ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close menu"
          className="rounded-[10px] p-1.5 text-charja-white/70 hover:bg-charja-white/10 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary Quick Actions */}
      <div className="mt-3 space-y-1.5">
        <button
          type="button"
          onClick={handleNewChat}
          title="New Chat"
          className={cn(
            "flex w-full items-center gap-2.5 rounded-[10px] bg-charja-teal px-3 py-2 text-[13px] font-medium text-charja-white shadow-[0_0_18px_rgba(13,148,136,0.35)] transition-all hover:bg-charja-teal/90",
            isCompact && "justify-center px-0"
          )}
        >
          <SquarePen className="h-4 w-4 shrink-0" />
          {!isCompact && <span>New Chat</span>}
        </button>

        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenSearch();
          }}
          title="Search (⌘K)"
          className={cn(
            "flex w-full items-center justify-between rounded-[10px] border border-charja-white/15 bg-charja-white/5 px-3 py-1.5 text-[13px] text-charja-white/80 transition-colors hover:bg-charja-white/10 hover:text-charja-white",
            isCompact && "justify-center px-0"
          )}
        >
          <span className="flex items-center gap-2.5">
            <Search className="h-4 w-4 shrink-0" />
            {!isCompact && <span>Search</span>}
          </span>
          {!isCompact && (
            <kbd className="rounded bg-charja-white/10 px-1.5 py-0.5 text-[10px] font-medium text-charja-white/75">
              ⌘K
            </kbd>
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Main navigation" className="mt-4 flex-1 space-y-0.5 overflow-y-auto">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/" || pathname === "/ai"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={onCloseMobile}
              title={item.label}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-[10px] border px-3 py-2 text-[13px] font-medium transition-all",
                isActive
                  ? "border-charja-teal/40 bg-charja-teal/20 text-charja-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
                  : "border-transparent text-charja-white/75 hover:bg-charja-white/10 hover:text-charja-white",
                isCompact && "justify-center px-0"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive ? "text-charja-teal" : "text-charja-white/65"
                )}
              />
              {!isCompact && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}

        {/* Collapsible Recent Conversations */}
        {!isCompact && (
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setRecentOpen((v) => !v)}
              className="flex w-full items-center justify-between rounded-[10px] px-3 py-1.5 text-xs font-medium text-charja-white/60 transition-colors hover:bg-charja-white/10 hover:text-charja-white"
            >
              <span>Recent</span>
              {recentOpen ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
            {recentOpen && (
              <div className="mt-0.5 space-y-0.5 pl-1">
                {RECENT_CHATS.map((chat) => (
                  <Link
                    key={chat.label}
                    href={chat.href}
                    onClick={onCloseMobile}
                    className="flex items-center gap-2.5 rounded-[10px] px-3 py-1.5 text-[12px] text-charja-white/70 transition-colors hover:bg-charja-white/10 hover:text-charja-white"
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{chat.label}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Collapsible Secondary Tools */}
        {!isCompact && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className="flex w-full items-center justify-between rounded-[10px] px-3 py-1.5 text-xs font-medium text-charja-white/60 transition-colors hover:bg-charja-white/10 hover:text-charja-white"
            >
              <span>Workspace tools</span>
              {moreOpen ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
            {moreOpen && (
              <div className="mt-0.5 space-y-0.5 pl-1">
                {SECONDARY_NAV.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={onCloseMobile}
                      className={cn(
                        "flex items-center gap-2.5 rounded-[10px] border px-3 py-1.5 text-[13px] font-medium transition-colors",
                        isActive
                          ? "border-charja-teal/40 bg-charja-teal/20 text-charja-white"
                          : "border-transparent text-charja-white/70 hover:bg-charja-white/10 hover:text-charja-white"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          isActive ? "text-charja-teal" : "text-charja-white/60"
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Bottom Profile Menu */}
      <div className="relative mt-2 border-t border-charja-white/15 pt-2">
        <button
          type="button"
          onClick={() => setProfileOpen((v) => !v)}
          title="Account & Settings"
          className={cn(
            "flex w-full items-center justify-between rounded-[10px] px-2 py-1.5 text-left transition-colors hover:bg-charja-white/10",
            isCompact && "justify-center px-0"
          )}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-charja-teal/40 bg-charja-teal/25 text-[11px] font-semibold text-charja-white">
              AP
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-charja-white">Avery Patel</p>
                <p className="truncate text-[11px] text-charja-white/60">THEKOLLI TECH</p>
              </div>
            )}
          </div>
          {!isCompact && <ChevronDown className="h-3.5 w-3.5 shrink-0 text-charja-white/60" />}
        </button>

        {profileOpen && (
          <div className="liquid-glass-dark absolute bottom-full left-0 right-0 z-30 mb-2 min-w-[200px] rounded-[14px] p-1.5">
            <Link
              href="/teams"
              onClick={() => {
                setProfileOpen(false);
                onCloseMobile();
              }}
              className="flex items-center gap-2 rounded-[10px] px-2.5 py-2 text-xs font-medium text-charja-white/85 hover:bg-charja-white/10 hover:text-charja-white"
            >
              <Users className="h-3.5 w-3.5 text-charja-teal" />
              Teams
            </Link>
            <Link
              href="/control"
              onClick={() => {
                setProfileOpen(false);
                onCloseMobile();
              }}
              className="flex items-center gap-2 rounded-[10px] px-2.5 py-2 text-xs font-medium text-charja-white/85 hover:bg-charja-white/10 hover:text-charja-white"
            >
              <Settings className="h-3.5 w-3.5 text-charja-teal" />
              Settings & Control
            </Link>
            <Link
              href="/control/plans"
              onClick={() => {
                setProfileOpen(false);
                onCloseMobile();
              }}
              className="flex items-center gap-2 rounded-[10px] px-2.5 py-2 text-xs font-medium text-charja-white/85 hover:bg-charja-white/10 hover:text-charja-white"
            >
              <Shield className="h-3.5 w-3.5 text-charja-teal" />
              Plans & Usage
            </Link>
            <Link
              href="/design-system"
              onClick={() => {
                setProfileOpen(false);
                onCloseMobile();
              }}
              className="flex items-center gap-2 rounded-[10px] px-2.5 py-2 text-xs font-medium text-charja-white/70 hover:bg-charja-white/10 hover:text-charja-white"
            >
              <Code2 className="h-3.5 w-3.5" />
              Design System (Dev)
            </Link>
            <div className="my-1 h-px bg-charja-white/15" />
            <div className="flex items-center gap-2 px-2.5 py-1.5 text-[11px] text-charja-white/55">
              <LogOut className="h-3 w-3" />
              Supabase Auth (Phase 2)
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          "hidden transition-all duration-200 lg:fixed lg:inset-y-3 lg:left-3 lg:z-30 lg:block",
          collapsed ? "lg:w-[68px]" : "lg:w-[248px]"
        )}
      >
        {renderSidebarContent(collapsed)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-charja-navy/50 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-3 left-3 z-50 w-[248px] max-w-[85vw]">
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}
