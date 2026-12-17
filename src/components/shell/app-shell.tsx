"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, SquarePen } from "lucide-react";
import { motion } from "framer-motion";
import { FloatingSidebar } from "@/components/shell/floating-sidebar";
import { ThemeToggleButton } from "@/components/theme/theme-switcher";
import { GlassDialog } from "@/components/ui/dialog";
import { CHARJA_NAV_ITEMS } from "@/config/navigation";
import { cn } from "@/lib/utils";

interface AppShellProps {
  supabaseConfigured: boolean;
  children: React.ReactNode;
}

function getPageTitle(pathname: string): string {
  if (pathname === "/" || pathname === "/ai") return "KOLLITE AI";
  if (pathname === "/design-system") return "Liquid Glass";
  if (pathname === "/control/plans") return "Plans";
  if (pathname.startsWith("/work/") && pathname.endsWith("/deliverables")) {
    return "Deliverables";
  }
  if (pathname.startsWith("/work/")) return "Execution Trace";
  if (pathname === "/browser/approval") return "Approval Gate";
  if (pathname === "/agents") return "Agents · Beans";
  if (pathname === "/computer") return "Computer · Spirit";
  const match = CHARJA_NAV_ITEMS.find((n) => pathname.startsWith(n.href) && n.href !== "/");
  return match?.label ?? "KOLLITE";
}

export function AppShell({ supabaseConfigured, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [cmdOpen, setCmdOpen] = React.useState(false);
  const [cmdQuery, setCmdQuery] = React.useState("");

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredItems = React.useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return CHARJA_NAV_ITEMS;
    return CHARJA_NAV_ITEMS.filter(
      (i) => i.label.toLowerCase().includes(q) || i.description.toLowerCase().includes(q)
    );
  }, [cmdQuery]);

  const title = getPageTitle(pathname);

  return (
    <div className="charja-canvas min-h-screen">
      <FloatingSidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((v) => !v)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onOpenSearch={() => setCmdOpen(true)}
      />

      <div
        className={cn(
          "pb-20 transition-all duration-200 lg:pb-0",
          collapsed ? "lg:pl-[92px]" : "lg:pl-[264px]"
        )}
      >
        {/* Minimal Top Bar */}
        <header className="sticky top-0 z-20 px-4 pt-3 sm:px-6 lg:px-8">
          <div className="mx-auto flex h-11 max-w-6xl items-center justify-between">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
                className="rounded-[10px] border border-charja-white/20 bg-charja-white/10 p-1.5 text-charja-white backdrop-blur-md lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <Link href="/" className="flex items-center gap-2 lg:hidden">
                <Image
                  src="/images/kollite-logo.png"
                  alt="KOLLITE"
                  width={20}
                  height={20}
                  className="h-5 w-5 object-contain"
                />
              </Link>
              <span className="text-sm font-semibold text-charja-white/95">{title}</span>
            </div>

            <div className="flex items-center gap-2">
              <ThemeToggleButton />
              <Link
                href="/?new=1"
                aria-label="New Chat"
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-charja-white/20 bg-charja-white/10 px-2.5 py-1.5 text-xs font-medium text-charja-white backdrop-blur-md transition-colors hover:bg-charja-white/20 lg:hidden"
              >
                <SquarePen className="h-3.5 w-3.5 text-charja-teal" />
              </Link>
              <Link
                href="/control"
                title={supabaseConfigured ? "Connected" : "Settings & Control"}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-charja-teal/45 bg-charja-teal/25 text-[11px] font-semibold text-charja-white backdrop-blur-md"
              >
                AP
              </Link>
            </div>
          </div>
        </header>

        <motion.main
          key={pathname}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="mx-auto max-w-6xl px-4 pb-10 pt-2 sm:px-6 lg:px-8"
        >
          {children}
        </motion.main>
      </div>

      {/* Quick Search (⌘K) */}
      <GlassDialog
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        title="Search KOLLITE"
      >
        <input
          type="text"
          autoFocus
          value={cmdQuery}
          onChange={(e) => setCmdQuery(e.target.value)}
          placeholder="Jump to AI, Agents, Work, Memory, Studio..."
          className="h-10 w-full rounded-[10px] border border-charja-edge bg-charja-white px-3 text-sm text-charja-ink focus:border-charja-teal focus:outline-none"
        />
        <div className="mt-3 max-h-64 space-y-1 overflow-y-auto">
          {filteredItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setCmdOpen(false);
                setCmdQuery("");
                router.push(item.href);
              }}
              className="flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-left text-sm font-medium text-charja-navy transition-colors hover:bg-charja-mist"
            >
              <span>{item.label}</span>
              <span className="text-xs text-charja-slate">{item.href}</span>
            </button>
          ))}
        </div>
      </GlassDialog>
    </div>
  );
}
