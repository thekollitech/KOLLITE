"use client";

import * as React from "react";
import { useTheme } from "@/components/theme/theme-provider";

interface Orb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  phase: number;
}

const OCEAN_DARK = {
  bg: ["#020b18", "#042038", "#05334a"] as const,
  orbs: [
    { color: "rgba(6, 182, 212, 0.88)", r: 0.44 },
    { color: "rgba(59, 130, 246, 0.85)", r: 0.42 },
    { color: "rgba(16, 185, 129, 0.75)", r: 0.36 },
    { color: "rgba(147, 197, 253, 0.70)", r: 0.30 },
    { color: "rgba(99, 102, 241, 0.75)", r: 0.36 }
  ]
};

const OCEAN_LIGHT = {
  bg: ["#f0f9ff", "#e0f2fe", "#f8fafc"] as const,
  orbs: [
    { color: "rgba(6, 182, 212, 0.22)", r: 0.44 },
    { color: "rgba(59, 130, 246, 0.18)", r: 0.42 },
    { color: "rgba(16, 185, 129, 0.16)", r: 0.36 },
    { color: "rgba(147, 197, 253, 0.24)", r: 0.30 },
    { color: "rgba(13, 148, 136, 0.15)", r: 0.36 }
  ]
};

export function OceanBackdrop() {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === "light";

  // Cursor-tracking specular lens flare across all Liquid Glass surfaces
  React.useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const els = document.querySelectorAll<HTMLElement>(
        ".liquid-glass, .liquid-glass-dark, .liquid-glass-composer"
      );
      els.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        el.style.setProperty("--mx", `${x}%`);
        el.style.setProperty("--my", `${y}%`);
      });
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = isLight ? OCEAN_LIGHT : OCEAN_DARK;
    const orbs: Orb[] = palette.orbs.map((o, i) => ({
      x: (i * 0.23 + 0.15) % 1,
      y: (i * 0.31 + 0.2) % 1,
      vx: (i % 2 === 0 ? 0.00024 : -0.00022),
      vy: (i % 3 === 0 ? 0.0002 : -0.00021),
      r: o.r,
      color: o.color,
      phase: i * 1.3
    }));

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    let tTime = 0;

    const draw = () => {
      tTime += 0.006;
      const w = canvas.width;
      const h = canvas.height;

      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, palette.bg[0]);
      bgGrad.addColorStop(0.5, palette.bg[1]);
      bgGrad.addColorStop(1, palette.bg[2]);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = isLight ? "multiply" : "screen";
      orbs.forEach((orb) => {
        orb.x += orb.vx + Math.sin(tTime + orb.phase) * 0.0002;
        orb.y += orb.vy + Math.cos(tTime * 0.9 + orb.phase) * 0.0002;

        if (orb.x < -0.15) orb.vx = Math.abs(orb.vx);
        if (orb.x > 1.15) orb.vx = -Math.abs(orb.vx);
        if (orb.y < -0.15) orb.vy = Math.abs(orb.vy);
        if (orb.y > 1.15) orb.vy = -Math.abs(orb.vy);

        const cx = orb.x * w;
        const cy = orb.y * h;
        const radius = orb.r * Math.max(w, h);

        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        g.addColorStop(0, orb.color);
        g.addColorStop(0.45, orb.color.replace(/0\.\d+\)/, isLight ? "0.08)" : "0.28)"));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.globalCompositeOperation = isLight ? "source-over" : "lighter";
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.strokeStyle = isLight
          ? i === 0
            ? "rgba(6, 182, 212, 0.14)"
            : i === 1
            ? "rgba(59, 130, 246, 0.12)"
            : "rgba(13, 148, 136, 0.10)"
          : i === 0
          ? "rgba(255, 255, 255, 0.14)"
          : i === 1
          ? "rgba(125, 211, 252, 0.18)"
          : "rgba(16, 185, 129, 0.14)";
        for (let x = 0; x <= w; x += 36) {
          const y =
            h * (0.28 + i * 0.22) +
            Math.sin(x * 0.0032 + tTime * (1.2 + i * 0.3) + i) * 75 +
            Math.cos(x * 0.0018 - tTime * 0.8) * 35;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      ctx.globalCompositeOperation = "source-over";
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [isLight]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
