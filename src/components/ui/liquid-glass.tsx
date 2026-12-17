"use client";

import * as React from "react";
import { ArrowLeft, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

/* 1. GlassSurface */
export interface GlassSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export function GlassSurface({
  className,
  interactive = false,
  children,
  ...props
}: GlassSurfaceProps) {
  return (
    <div
      className={cn(
        "liquid-glass rounded-[28px]",
        interactive && "transition-transform duration-200 hover:-translate-y-0.5",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/* 2. GlassButton */
export interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  variant?: "pill" | "primary" | "danger";
}

export function GlassButton({
  className,
  active = false,
  variant = "pill",
  children,
  ...props
}: GlassButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-all active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
        variant === "pill" &&
          "glass-pill text-charja-white",
        variant === "primary" &&
          "border border-charja-teal/70 bg-charja-teal/85 text-white shadow-[0_8px_22px_rgba(13,148,136,0.35),inset_0_1px_1px_rgba(255,255,255,0.4)] hover:bg-charja-teal",
        variant === "danger" &&
          "border border-rose-300/45 bg-rose-500/75 text-white shadow-[0_8px_22px_rgba(244,63,94,0.28)] hover:bg-rose-500/90",
        active && "border-charja-teal/80 ring-2 ring-charja-teal/35",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/* 3. GlassSearch */
export interface GlassSearchProps extends React.InputHTMLAttributes<HTMLInputElement> {
  wrapperClassName?: string;
}

export function GlassSearch({ wrapperClassName, className, ...props }: GlassSearchProps) {
  return (
    <div className={cn("relative", wrapperClassName)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charja-white/60" />
      <input
        type="search"
        className={cn(
          "glass-input h-9 w-full rounded-full pl-9 pr-4 text-xs text-charja-white placeholder:text-charja-white/55",
          className
        )}
        {...props}
      />
    </div>
  );
}

/* 4. GlassSection */
export function GlassSection({
  title,
  description,
  children,
  className
}: {
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-[20px] border border-white/20 bg-white/8 p-4 backdrop-blur-md",
        "html-light-surface",
        className
      )}
    >
      {(title || description) && (
        <div className="mb-3">
          {title && <h3 className="text-sm font-semibold text-charja-white">{title}</h3>}
          {description && (
            <p className="mt-0.5 text-xs text-charja-white/70">{description}</p>
          )}
        </div>
      )}
      {children}
    </section>
  );
}

/* 5. GlassToggle */
export function GlassToggle({
  label,
  description,
  checked,
  onChange,
  disabled = false
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/12 py-3 last:border-b-0">
      <div className="min-w-0">
        <p className="text-sm font-medium text-charja-white">{label}</p>
        {description && <p className="mt-0.5 text-xs text-charja-white/65">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-[30px] w-[50px] shrink-0 items-center rounded-full border transition-all duration-300",
          checked
            ? "border-white/65 bg-charja-teal shadow-[0_0_16px_rgba(13,148,136,0.45),inset_0_1px_1px_rgba(255,255,255,0.65)]"
            : "border-white/30 bg-white/15 shadow-[inset_0_2px_6px_rgba(0,0,0,0.22)]",
          disabled && "opacity-50"
        )}
      >
        <span
          className={cn(
            "inline-block h-6 w-6 rounded-full bg-white shadow-[0_3px_8px_rgba(0,0,0,0.28)] transition-transform duration-300",
            checked ? "translate-x-[22px]" : "translate-x-[2px]"
          )}
        />
      </button>
    </div>
  );
}

/* 6. GlassPopover */
export function GlassPopover({
  open,
  children,
  className
}: {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 420, damping: 28 }}
          className={cn("liquid-glass rounded-[22px] p-2", className)}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* 7. GlassDropdown */
export function GlassDropdown({
  open,
  children,
  className
}: {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 6, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 6, scale: 0.97 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className={cn("liquid-glass rounded-[16px] p-1.5", className)}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* 8. GlassModal — Centered Floating Liquid Glass Panel */
export function GlassModal({
  open,
  onClose,
  onBack,
  canGoBack = false,
  title,
  subtitle,
  icon,
  children,
  className,
  closeOnBackdrop = true
}: {
  open: boolean;
  onClose: () => void;
  onBack?: () => void;
  canGoBack?: boolean;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  closeOnBackdrop?: boolean;
}) {
  const closeBtnRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center p-2 sm:items-center sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          {/* Translucent Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              if (closeOnBackdrop) onClose();
            }}
            className="fixed inset-0 bg-[#020b18]/35 backdrop-blur-md"
          />

          {/* Centered Floating Liquid Glass Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 16 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className={cn(
              "liquid-glass relative z-10 flex max-h-[80vh] w-full max-w-[660px] flex-col overflow-hidden rounded-[28px]",
              className
            )}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/15 px-5 py-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                {canGoBack && onBack && (
                  <button
                    type="button"
                    onClick={onBack}
                    aria-label="Back to previous setting"
                    className="glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-charja-white"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                )}
                {icon && (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-white/30 bg-white/15 shadow-inner">
                    {icon}
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold text-charja-white sm:text-lg">
                    {title}
                  </h2>
                  {subtitle && (
                    <p className="truncate text-xs text-charja-white/65">{subtitle}</p>
                  )}
                </div>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="glass-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-charja-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="glass-scroll flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
