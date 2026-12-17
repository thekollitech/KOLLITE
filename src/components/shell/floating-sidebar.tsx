"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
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
import { ThemePreferenceControl } from "@/components/theme/theme-switcher";

const PRIMARY_NAV = [
  { label: "KOLLITE AI", href: "/", icon: Sparkles, tooltip: "KOLLITE AI" },
  { label: "Agents", href: "/agents", icon: Bot, tooltip: "Agents · Beans (Persistent AI Agents)" },
  { label: "Work", href: "/work", icon: CheckSquare, tooltip: "Work & Delegated Tasks" },
  { label: "Memory", href: "/memory", icon: Database, tooltip: "Persistent Memory" },
  { label: "Projects", href: "/create", icon: FolderKanban, tooltip: "Projects & Deliverables" }
];

const SECONDARY_NAV = [
  { label: "Browser", href: "/browser", icon: Globe, tooltip: "Isolated Browser" },
  { label: "Computer", href: "/computer", icon: Cpu, tooltip: "Computer · Spirit (Real-time Computer Use)" },
  { label: "Studio", href: "/studio", icon: Code2, tooltip: "Code Studio" },
  { label: "Flow", href: "/flow", icon: GitBranch, tooltip: "Workflow Builder" },
  { label: "Create", href: "/create", icon: Sparkles, tooltip: "Create Deliverables" },
  { label: "Connect", href: "/connect", icon: Plug, tooltip: "Connected Apps" }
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
  const [hoveredDockTip, setHoveredDockTip] = React.useState<{ label: string; top: number } | null>(null);

  const isSecondaryActive = SECONDARY_NAV.some((item) => pathname.startsWith(item.href));

  React.useEffect(() => {
    if (isSecondaryActive) setMoreOpen(true);
  }, [isSecondaryActive]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProfileOpen(false);
        onCloseMobile();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCloseMobile]);

  const handleNewChat = () => {
    onCloseMobile();
    router.push("/?new=1");
  };

  const renderTileButton = (
    Icon: typeof Sparkles,
    isActive: boolean,
    accentPrimary = false
  ) => (
    <motion.span
      whileHover={{ scale: 1.12, y: -1 }}
      whileTap={{ scale: 0.94 }}
      transition={{ type: "spring", stiffness: 460, damping: 24 }}
      className={cn(
        "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[14px] border transition-colors duration-200",
        accentPrimary
          ? "border-charja-teal/70 bg-charja-teal text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_8px_20px_rgba(13,148,136,0.44)]"
          : isActive
          ? "border-charja-teal/70 bg-charja-teal text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_8px_20px_rgba(13,148,136,0.38)]"
          : "border-charja-white/20 bg-charja-white/10 text-charja-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] group-hover:border-charja-teal/45 group-hover:bg-charja-white/15 group-hover:text-charja-white"
      )}
    >
      <Icon className="h-4 w-4" />
      {isActive && !accentPrimary && (
        <span className="absolute -bottom-1 h-1 w-1 rounded-full bg-charja-teal shadow-[0_0_6px_#0D9488]" />
      )}
    </motion.span>
  );

  const renderSidebarContent = (isCompact: boolean) => (
    <div className="liquid-glass-dark flex h-full flex-col rounded-[26px] p-3 text-charja-white">
      {/* Brand + Collapse */}
      <div className={cn("flex items-center justify-between gap-2 px-1 py-1", isCompact && "flex-col")}>
        <Link
          href="/"
          onClick={onCloseMobile}
          title="KOLLITE Home"
          className="flex items-center gap-2.5 overflow-hidden rounded-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charja-teal"
        >
          <Image
            src="/images/kollite-logo.png"
            alt="KOLLITE"
            width={28}
            height={28}
            className="h-7 w-7 shrink-0 object-contain"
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
          aria-label={isCompact ? "Expand dock" : "Collapse to icon dock"}
          title={isCompact ? "Expand dock" : "Collapse to icon dock"}
          className="hidden rounded-[11px] border border-transparent p-1.5 text-charja-white/70 transition-colors hover:border-charja-white/15 hover:bg-charja-white/10 hover:text-charja-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charja-teal lg:inline-flex"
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

      {/* Primary Dock Actions */}
      <div className="mt-3 space-y-1.5">
        <button
          type="button"
          onClick={handleNewChat}
          title="New Chat"
          className={cn(
            "group flex w-full items-center gap-2.5 rounded-[14px] p-1 text-[13px] font-medium text-charja-white transition-all hover:bg-charja-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charja-teal",
            isCompact && "justify-center p-0"
          )}
        >
          {renderTileButton(SquarePen, true, true)}
          {!isCompact && <span className="truncate pr-2">New Chat</span>}
        </button>

        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenSearch();
          }}
          title="Search (⌘K)"
          className={cn(
            "group flex w-full items-center justify-between rounded-[14px] p-1 text-[13px] text-charja-white/80 transition-all hover:bg-charja-white/10 hover:text-charja-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charja-teal",
            isCompact && "justify-center p-0"
          )}
        >
          <span className="flex items-center gap-2.5">
            {renderTileButton(Search, false)}
            {!isCompact && <span>Search</span>}
          </span>
          {!isCompact && (
            <kbd className="mr-1.5 rounded bg-charja-white/10 px-1.5 py-0.5 text-[10px] font-medium text-charja-white/75">
              ⌘K
            </kbd>
          )}
        </button>
      </div>

      <div className="my-2.5 h-px bg-charja-white/15" />

      {/* Main Dock Navigation */}
      <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden pr-0.5">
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
              onMouseEnter={(e) => {
                if (isCompact) {
                  setHoveredDockTip({ label: item.label, top: e.currentTarget.getBoundingClientRect().top });
                }
              }}
              onMouseLeave={() => setHoveredDockTip(null)}
              onFocus={(e) => {
                if (isCompact) {
                  setHoveredDockTip({ label: item.label, top: e.currentTarget.getBoundingClientRect().top });
                }
              }}
              onBlur={() => setHoveredDockTip(null)}
              title={item.tooltip}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-2.5 rounded-[16px] p-1 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charja-teal",
                isActive
                  ? "text-charja-white"
                  : "text-charja-white/75 hover:bg-charja-white/10 hover:text-charja-white",
                isCompact && "justify-center p-0"
              )}
            >
              {isActive && !isCompact && (
                <motion.span
                  layoutId="kollite-dock-active-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="liquid-glass-dock-pill absolute inset-0 -z-10 rounded-[16px]"
                />
              )}
              {renderTileButton(Icon, isActive)}
              {!isCompact && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}

        {/* Expandable Secondary Dock Modules */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            title="Workspace tools"
            className={cn(
              "flex w-full items-center justify-between rounded-[12px] px-2.5 py-1.5 text-xs font-medium text-charja-white/60 transition-colors hover:bg-charja-white/10 hover:text-charja-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charja-teal",
              isCompact && "justify-center px-0"
            )}
          >
            {!isCompact && <span>Workspace tools</span>}
            {moreOpen ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>

          <AnimatePresence initial={false}>
            {moreOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={cn("mt-1 space-y-1 overflow-hidden", !isCompact && "pl-0.5")}
              >
                {SECONDARY_NAV.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={onCloseMobile}
                      onMouseEnter={(e) => {
                        if (isCompact) {
                          setHoveredDockTip({ label: item.label, top: e.currentTarget.getBoundingClientRect().top });
                        }
                      }}
                      onMouseLeave={() => setHoveredDockTip(null)}
                      title={item.tooltip}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "group relative flex items-center gap-2.5 rounded-[16px] p-1 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charja-teal",
                        isActive
                          ? "text-charja-white"
                          : "text-charja-white/75 hover:bg-charja-white/10 hover:text-charja-white",
                        isCompact && "justify-center p-0"
                      )}
                    >
                      {isActive && !isCompact && (
                        <motion.span
                          layoutId="kollite-dock-active-pill"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="liquid-glass-dock-pill absolute inset-0 -z-10 rounded-[16px]"
                        />
                      )}
                      {renderTileButton(Icon, isActive)}
                      {!isCompact && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Collapsible Recent Conversations */}
        {!isCompact && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setRecentOpen((v) => !v)}
              aria-expanded={recentOpen}
              className="flex w-full items-center justify-between rounded-[12px] px-2.5 py-1.5 text-xs font-medium text-charja-white/60 transition-colors hover:bg-charja-white/10 hover:text-charja-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charja-teal"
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
                    className="flex items-center gap-2.5 rounded-[10px] px-2.5 py-1.5 text-[12px] text-charja-white/70 transition-colors hover:bg-charja-white/10 hover:text-charja-white"
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{chat.label}</span>
                  </Link>
                ))}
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
          aria-expanded={profileOpen}
          title="Account & Appearance"
          className={cn(
            "flex w-full items-center justify-between rounded-[14px] px-1.5 py-1.5 text-left transition-colors hover:bg-charja-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charja-teal",
            isCompact && "justify-center px-0"
          )}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[11px] border border-charja-teal/45 bg-charja-teal/25 text-[11px] font-semibold text-charja-white">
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
          <div className="liquid-glass-dark absolute bottom-full left-0 z-30 mb-2 w-[224px] rounded-[18px] p-2">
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
            <div className="my-1.5 h-px bg-charja-white/15" />
            <div className="px-2 py-1">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-charja-white/55">
                Appearance
              </p>
              <ThemePreferenceControl />
            </div>
            <div className="my-1.5 h-px bg-charja-white/15" />
            <Link
              href="/login"
              onClick={() => {
                setProfileOpen(false);
                onCloseMobile();
              }}
              className="flex items-center gap-2 rounded-[10px] px-2.5 py-1.5 text-[11px] text-charja-white/65 hover:bg-charja-white/10 hover:text-charja-white"
            >
              <LogOut className="h-3 w-3" />
              Account & Sign In
            </Link>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Floating Liquid Glass Dock */}
      <aside
        className={cn(
          "hidden transition-all duration-200 lg:fixed lg:inset-y-3 lg:left-3 lg:z-30 lg:block",
          collapsed ? "lg:w-[76px]" : "lg:w-[248px]"
        )}
      >
        {renderSidebarContent(collapsed)}
      </aside>

      {/* Floating Glass Tooltip Pill for Collapsed Icon Dock */}
      <AnimatePresence>
        {collapsed && hoveredDockTip && (
          <motion.div
            key={hoveredDockTip.label}
            initial={{ opacity: 0, x: -6, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -4, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 480, damping: 28 }}
            style={{ top: hoveredDockTip.top + 4, left: 96 }}
            className="liquid-glass-dark pointer-events-none fixed z-50 hidden whitespace-nowrap rounded-[12px] px-3 py-1.5 text-xs font-medium text-charja-white lg:block"
          >
            {hoveredDockTip.label}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Floating Bottom Glass Dock */}
      <nav
        aria-label="Mobile quick dock"
        className="liquid-glass-dark fixed bottom-3 left-3 right-3 z-30 flex items-center justify-around rounded-[22px] px-2 py-1.5 lg:hidden"
      >
        {PRIMARY_NAV.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/" || pathname === "/ai"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.label}
              href={item.href}
              title={item.label}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              className="group flex items-center justify-center rounded-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charja-teal"
            >
              {renderTileButton(Icon, isActive)}
            </Link>
          );
        })}
      </nav>

      {/* Mobile / Tablet Slide-In Floating Dock */}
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
