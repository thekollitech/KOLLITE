"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  CheckSquare,
  Code2,
  Cpu,
  Database,
  FolderKanban,
  GitBranch,
  Globe,
  Grid2x2,
  LogOut,
  Plug,
  Search,
  Settings,
  Shield,
  Sparkles,
  SquarePen,
  Users
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemePreferenceControl } from "@/components/theme/theme-switcher";

const PRIMARY_NAV = [
  { label: "KOLLITE AI", href: "/", icon: Sparkles, tooltip: "KOLLITE AI" },
  { label: "Agents", href: "/agents", icon: Bot, tooltip: "Agents · Beans" },
  { label: "Work", href: "/work", icon: CheckSquare, tooltip: "Work & Tasks" },
  { label: "Memory", href: "/memory", icon: Database, tooltip: "Memory" },
  { label: "Projects", href: "/create", icon: FolderKanban, tooltip: "Projects" }
];

const SECONDARY_NAV = [
  { label: "Browser", href: "/browser", icon: Globe, tooltip: "Browser" },
  { label: "Computer", href: "/computer", icon: Cpu, tooltip: "Computer · Spirit" },
  { label: "Studio", href: "/studio", icon: Code2, tooltip: "Studio" },
  { label: "Flow", href: "/flow", icon: GitBranch, tooltip: "Flow" },
  { label: "Create", href: "/create", icon: Sparkles, tooltip: "Create" },
  { label: "Connect", href: "/connect", icon: Plug, tooltip: "Connect" }
];

interface FloatingSidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  onOpenSearch: () => void;
}

export function FloatingSidebar({
  onCloseMobile = () => {},
  onOpenSearch
}: FloatingSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [profileOpen, setProfileOpen] = React.useState(false);
  const [hoveredTip, setHoveredTip] = React.useState<{ label: string; left: number; top: number } | null>(null);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProfileOpen(false);
        setMoreOpen(false);
        onCloseMobile();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCloseMobile]);

  const handleNewChat = () => {
    setMoreOpen(false);
    setProfileOpen(false);
    router.push("/?new=1");
  };

  const showTip = (label: string, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    setHoveredTip({ label, left: rect.left + rect.width / 2, top: rect.top - 10 });
  };

  const tileClasses = (isActive: boolean, accentPrimary = false) =>
    cn(
      "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] border transition-colors duration-200",
      accentPrimary
        ? "border-charja-teal/70 bg-charja-teal text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_8px_20px_rgba(13,148,136,0.44)]"
        : isActive
        ? "border-charja-teal/70 bg-charja-teal text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_8px_20px_rgba(13,148,136,0.38)]"
        : "border-charja-white/20 bg-charja-white/10 text-charja-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] hover:border-charja-teal/45 hover:bg-charja-white/15 hover:text-charja-white"
    );

  return (
    <>
      {/* Floating Tooltip Pill above Dock */}
      <AnimatePresence>
        {hoveredTip && (
          <motion.div
            key={hoveredTip.label}
            initial={{ opacity: 0, y: 4, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 2, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 460, damping: 28 }}
            style={{ left: hoveredTip.left, top: hoveredTip.top, transform: "translate(-50%, -100%)" }}
            className="liquid-glass-dark pointer-events-none fixed z-50 hidden whitespace-nowrap rounded-[11px] px-2.5 py-1 text-xs font-medium text-charja-white sm:block"
          >
            {hoveredTip.label}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expandable Workspace Tools Popover above Dock */}
      <AnimatePresence>
        {moreOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            className="liquid-glass-dark fixed bottom-20 left-1/2 z-40 w-[300px] -translate-x-1/2 rounded-[22px] p-2.5"
          >
            <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-charja-white/55">
              Workspace Tools
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {SECONDARY_NAV.map((item) => {
                const Icon = item.icon;
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    title={item.tooltip}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-[14px] p-2 text-[11px] font-medium transition-colors",
                      isActive
                        ? "bg-charja-teal text-white"
                        : "text-charja-white/80 hover:bg-charja-white/10 hover:text-charja-white"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Account, Appearance & Settings Popover above Dock */}
      <AnimatePresence>
        {profileOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            className="liquid-glass-dark fixed bottom-20 left-1/2 z-40 w-[240px] -translate-x-1/2 rounded-[20px] p-2 sm:left-auto sm:right-6 sm:translate-x-0"
          >
            <Link
              href="/teams"
              onClick={() => setProfileOpen(false)}
              className="flex items-center gap-2 rounded-[10px] px-2.5 py-2 text-xs font-medium text-charja-white/85 hover:bg-charja-white/10 hover:text-charja-white"
            >
              <Users className="h-3.5 w-3.5 text-charja-teal" />
              Teams
            </Link>
            <Link
              href="/control"
              onClick={() => setProfileOpen(false)}
              className="flex items-center gap-2 rounded-[10px] px-2.5 py-2 text-xs font-medium text-charja-white/85 hover:bg-charja-white/10 hover:text-charja-white"
            >
              <Settings className="h-3.5 w-3.5 text-charja-teal" />
              Settings & Mascots
            </Link>
            <Link
              href="/control/plans"
              onClick={() => setProfileOpen(false)}
              className="flex items-center gap-2 rounded-[10px] px-2.5 py-2 text-xs font-medium text-charja-white/85 hover:bg-charja-white/10 hover:text-charja-white"
            >
              <Shield className="h-3.5 w-3.5 text-charja-teal" />
              Plans & Usage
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
              onClick={() => setProfileOpen(false)}
              className="flex items-center gap-2 rounded-[10px] px-2.5 py-1.5 text-[11px] text-charja-white/70 hover:bg-charja-white/10 hover:text-charja-white"
            >
              <LogOut className="h-3 w-3" />
              KOLLITE ID · Sign In
            </Link>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Unified Horizontal Floating Bottom Navigation Dock */}
      <nav
        aria-label="KOLLITE bottom navigation dock"
        className="liquid-glass-dark fixed bottom-3 left-1/2 z-30 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1.5 overflow-x-auto rounded-[24px] px-2.5 py-2"
      >
        <Link
          href="/"
          title="KOLLITE"
          onMouseEnter={(e) => showTip("KOLLITE", e.currentTarget)}
          onMouseLeave={() => setHoveredTip(null)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] border border-charja-white/15 bg-charja-white/10 transition hover:scale-105"
        >
          <Image src="/images/kollite-logo.png" alt="KOLLITE" width={24} height={24} className="h-6 w-6 object-contain" />
        </Link>

        <motion.button
          type="button"
          onClick={handleNewChat}
          title="New Chat"
          aria-label="New Chat"
          onMouseEnter={(e) => showTip("New Chat", e.currentTarget)}
          onMouseLeave={() => setHoveredTip(null)}
          whileHover={{ scale: 1.12, y: -3 }}
          whileTap={{ scale: 0.94 }}
          transition={{ type: "spring", stiffness: 460, damping: 24 }}
          className={tileClasses(true, true)}
        >
          <SquarePen className="h-4 w-4" />
        </motion.button>

        <motion.button
          type="button"
          onClick={onOpenSearch}
          title="Search (⌘K)"
          aria-label="Search"
          onMouseEnter={(e) => showTip("Search (⌘K)", e.currentTarget)}
          onMouseLeave={() => setHoveredTip(null)}
          whileHover={{ scale: 1.12, y: -3 }}
          whileTap={{ scale: 0.94 }}
          transition={{ type: "spring", stiffness: 460, damping: 24 }}
          className={tileClasses(false)}
        >
          <Search className="h-4 w-4" />
        </motion.button>

        <span className="mx-0.5 h-6 w-px shrink-0 bg-charja-white/20" aria-hidden="true" />

        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/" ? pathname === "/" || pathname === "/ai" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.label}
              href={item.href}
              title={item.tooltip}
              aria-label={item.tooltip}
              aria-current={isActive ? "page" : undefined}
              onClick={() => {
                setMoreOpen(false);
                setProfileOpen(false);
              }}
              onMouseEnter={(e) => showTip(item.tooltip, e.currentTarget)}
              onMouseLeave={() => setHoveredTip(null)}
              className="relative shrink-0 rounded-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charja-teal"
            >
              <motion.span
                whileHover={{ scale: 1.14, y: -4 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: "spring", stiffness: 460, damping: 24 }}
                className={tileClasses(isActive)}
              >
                <Icon className="h-4 w-4" />
                {isActive && (
                  <motion.span
                    layoutId="kollite-bottom-dock-dot"
                    className="absolute -bottom-1.5 h-1 w-1 rounded-full bg-charja-teal shadow-[0_0_6px_#0D9488]"
                  />
                )}
              </motion.span>
            </Link>
          );
        })}

        <span className="mx-0.5 h-6 w-px shrink-0 bg-charja-white/20" aria-hidden="true" />

        <motion.button
          type="button"
          onClick={() => {
            setProfileOpen(false);
            setMoreOpen((v) => !v);
          }}
          aria-expanded={moreOpen}
          aria-label="Workspace Tools"
          title="Workspace Tools"
          onMouseEnter={(e) => showTip("Workspace Tools", e.currentTarget)}
          onMouseLeave={() => setHoveredTip(null)}
          whileHover={{ scale: 1.12, y: -3 }}
          whileTap={{ scale: 0.94 }}
          transition={{ type: "spring", stiffness: 460, damping: 24 }}
          className={tileClasses(moreOpen)}
        >
          <Grid2x2 className="h-4 w-4" />
        </motion.button>

        <motion.button
          type="button"
          onClick={() => {
            setMoreOpen(false);
            setProfileOpen((v) => !v);
          }}
          aria-expanded={profileOpen}
          aria-label="Account & Settings"
          title="Account & Settings"
          onMouseEnter={(e) => showTip("Account & Settings", e.currentTarget)}
          onMouseLeave={() => setHoveredTip(null)}
          whileHover={{ scale: 1.1, y: -2 }}
          whileTap={{ scale: 0.94 }}
          transition={{ type: "spring", stiffness: 460, damping: 24 }}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] border border-charja-teal/45 bg-charja-teal/25 text-xs font-semibold text-charja-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charja-teal"
        >
          AP
        </motion.button>
      </nav>
    </>
  );
}
