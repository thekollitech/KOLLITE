"use client";

import * as React from "react";
import { Monitor, PanelRight, Pause, Play, ShieldAlert, Square } from "lucide-react";
import { SpiritMascot } from "@/components/mascots/mascot-provider";
import { Button } from "@/components/ui/button";
import { GlassDialog } from "@/components/ui/dialog";
import { StatusIndicator } from "@/components/ui/status-badge";
import type { ComputerSession, ScreenAnnotation } from "@/lib/contracts/execution";

export function ComputerView() {
  const [session, setSession] = React.useState<ComputerSession | null>(null);
  const [inspectorOpen, setInspectorOpen] = React.useState(false);
  const [streamActive, setStreamActive] = React.useState(false);
  const [escCount, setEscCount] = React.useState(0);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const mediaStreamRef = React.useRef<MediaStream | null>(null);

  const startLiveSession = async (withScreenCapture: boolean) => {
    const res = await fetch("/api/computer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        op: "start",
        target: "browser",
        transportMode: withScreenCapture ? "webrtc_live" : "sampled_frames_fallback"
      })
    });
    const data = (await res.json()) as { session?: ComputerSession };
    if (data.session) {
      setSession(data.session);
    }

    if (withScreenCapture && typeof navigator !== "undefined" && navigator.mediaDevices?.getDisplayMedia) {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: false
        });
        mediaStreamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setStreamActive(true);
      } catch {
        setStreamActive(false);
      }
    }
  };

  const handleTakeOver = React.useCallback(
    async (reason: string) => {
      if (!session || session.status === "user_takeover" || session.status === "terminated") return;
      const res = await fetch("/api/computer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op: "takeover", sessionId: session.id, reason })
      });
      const data = (await res.json()) as { session?: ComputerSession };
      if (data.session) setSession(data.session);
    },
    [session]
  );

  const handleReturnControl = async () => {
    if (!session) return;
    const res = await fetch("/api/computer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ op: "return_control", sessionId: session.id })
    });
    const data = (await res.json()) as { session?: ComputerSession };
    if (data.session) setSession(data.session);
  };

  const handleTerminate = React.useCallback(async () => {
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
    setStreamActive(false);
    if (!session) return;
    const res = await fetch("/api/computer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ op: "terminate", sessionId: session.id })
    });
    const data = (await res.json()) as { session?: ComputerSession };
    if (data.session) setSession(data.session);
  }, [session]);

  const handleAnnotateDemo = async () => {
    if (!session) return;
    const annotation: ScreenAnnotation = {
      id: `ann-${Date.now()}`,
      kind: "highlight",
      x: 0.25,
      y: 0.3,
      width: 0.35,
      height: 0.14,
      text: "Target control"
    };
    const res = await fetch("/api/computer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        op: "action",
        sessionId: session.id,
        action: { type: "annotate", annotation }
      })
    });
    const data = (await res.json()) as { session?: ComputerSession };
    if (data.session) setSession(data.session);
  };

  // Escape x2 immediate emergency kill
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && session && session.status !== "terminated") {
        setEscCount((c) => {
          if (c + 1 >= 2) {
            void handleTerminate();
            return 0;
          }
          setTimeout(() => setEscCount(0), 900);
          return c + 1;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [session, handleTerminate]);

  return (
    <div className="mx-auto max-w-5xl space-y-4 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <SpiritMascot size={36} className="h-9 w-9 shrink-0 object-contain" />
          <h1 className="text-xl font-semibold text-charja-white">Computer</h1>
          <StatusIndicator label="SPIRIT" tone="teal" />
          <StatusIndicator
            label={session ? session.status.replace("_", " ") : "Ready"}
            tone={session?.status === "active" ? "teal" : "neutral"}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!session || session.status === "terminated" ? (
            <>
              <Button variant="accent" size="sm" onClick={() => void startLiveSession(true)}>
                <Monitor className="h-3.5 w-3.5" />
                Share Screen & Start
              </Button>
              <Button variant="outline" size="sm" onClick={() => void startLiveSession(false)}>
                Start Sandbox Session
              </Button>
            </>
          ) : (
            <>
              {session.status === "user_takeover" ? (
                <Button variant="accent" size="sm" onClick={() => void handleReturnControl()}>
                  <Play className="h-3.5 w-3.5" />
                  Return Control
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleTakeOver("User clicked Take Control")}
                >
                  <Pause className="h-3.5 w-3.5" />
                  Take Control
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => void handleAnnotateDemo()}>
                Add Annotation
              </Button>
              <Button variant="primary" size="sm" onClick={() => void handleTerminate()}>
                <Square className="h-3.5 w-3.5" />
                Stop
              </Button>
            </>
          )}
          <Button variant="outline" size="sm" onClick={() => setInspectorOpen(true)}>
            <PanelRight className="h-3.5 w-3.5" />
            Inspector
          </Button>
        </div>
      </div>

      {/* Live Video / Interactive Surface */}
      <div
        onMouseDown={() => void handleTakeOver("Physical mouse input")}
        className="liquid-glass-dark relative min-h-[420px] overflow-hidden rounded-[22px] p-4"
      >
        {streamActive ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="h-[400px] w-full rounded-[14px] bg-charja-navy object-contain"
          />
        ) : (
          <div className="flex h-[400px] flex-col items-center justify-center rounded-[14px] border border-charja-white/15 bg-charja-navy/50 text-center">
            <Monitor className="h-10 w-10 text-charja-teal" />
            <p className="mt-3 text-sm font-medium text-charja-white">
              {session
                ? `Session ${session.id} (${session.transportMode})`
                : "Start a live screen-share or sandboxed session"}
            </p>
            <p className="mt-1 max-w-md text-xs text-charja-white/65">
              Click anywhere on the surface or press Esc twice to interrupt agent control
              immediately.
            </p>
          </div>
        )}

        {/* Non-obstructive Screen Annotations Layer */}
        <div className="pointer-events-none absolute inset-4">
          {session?.annotations.map((ann) => (
            <div
              key={ann.id}
              style={{
                left: `${ann.x * 100}%`,
                top: `${ann.y * 100}%`,
                width: ann.width ? `${ann.width * 100}%` : undefined,
                height: ann.height ? `${ann.height * 100}%` : undefined
              }}
              className="absolute rounded-[10px] border-2 border-charja-teal bg-charja-teal/15 px-2 py-1 text-[11px] font-semibold text-charja-white"
            >
              {ann.text}
            </div>
          ))}
        </div>

        {session?.status === "user_takeover" && (
          <div className="mt-3 flex items-center gap-2 rounded-[10px] border border-charja-teal/40 bg-charja-teal/20 px-3 py-2 text-xs text-charja-white">
            <ShieldAlert className="h-4 w-4 text-charja-teal" />
            <span>
              User has control. Agent actions are blocked until you click &quot;Return Control&quot;.
            </span>
          </div>
        )}
      </div>

      <GlassDialog
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        title="Computer session inspector"
        description={session ? `ID: ${session.id} · ${session.target}` : "No active session"}
      >
        <div className="space-y-2 text-xs text-charja-slate">
          <p>
            <strong className="text-charja-navy">Transport:</strong>{" "}
            {session?.transportMode ?? "Not started"}
          </p>
          <p>
            <strong className="text-charja-navy">Actions recorded:</strong>{" "}
            {session?.actionHistory.length ?? 0}
          </p>
          <p>
            <strong className="text-charja-navy">Emergency shortcut:</strong> Press Esc twice to
            terminate immediately.
          </p>
        </div>
      </GlassDialog>
    </div>
  );
}
