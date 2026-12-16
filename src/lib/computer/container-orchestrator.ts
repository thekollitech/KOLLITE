import crypto from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TenantContext } from "../contracts/execution.ts";

const execFileAsync = promisify(execFile);

const IMAGE_NAME = process.env.KOLLITE_COMPUTER_IMAGE || "charja-cloud-computer:latest";
const MAX_CONCURRENT_PER_WORKSPACE = Number(process.env.KOLLITE_MAX_WORKSPACE_COMPUTERS ?? 2);
const DEFAULT_TTL_MS = 30 * 60_000;

export interface IsolatedContainerInfo {
  containerId: string;
  vncPort: number;
  controlPort: number;
  controlToken: string;
  cpuLimit: string;
  memoryLimitMb: number;
  expiresAt: string;
}

// In-memory token map (never persisted to client-readable columns)
const sessionControlTokens = new Map<string, string>();

export function getControlTokenForContainer(containerId: string): string | undefined {
  return sessionControlTokens.get(containerId);
}

async function dockerPort(containerId: string, containerPort: number): Promise<number> {
  const { stdout } = await execFileAsync("docker", ["port", containerId, `${containerPort}/tcp`]);
  const line = stdout.trim().split(/\r?\n/)[0] ?? "";
  const portStr = line.split(":").pop();
  const port = Number(portStr);
  if (!Number.isFinite(port) || port <= 0) {
    throw new Error(`Failed to resolve mapped port for ${containerId}:${containerPort}`);
  }
  return port;
}

async function waitForContainerHealth(controlPort: number, vncPort: number): Promise<void> {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    try {
      const [hRes, vRes] = await Promise.all([
        fetch(`http://127.0.0.1:${controlPort}/health`, { signal: AbortSignal.timeout(1500) }),
        fetch(`http://127.0.0.1:${vncPort}/vnc.html`, { signal: AbortSignal.timeout(1500) })
      ]);
      if (hRes.ok && vRes.ok) return;
    } catch {
      // Retry until both control API and noVNC stream are ready
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error(
    `Cloud computer container failed health check on control=${controlPort} / vnc=${vncPort}`
  );
}

export async function provisionIsolatedContainer(
  tenant: TenantContext,
  sb?: SupabaseClient
): Promise<IsolatedContainerInfo> {
  if (sb) {
    const { count, error } = await sb
      .from("computer_sessions")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", tenant.workspaceId)
      .eq("target", "cloud_computer")
      .in("status", ["provisioning", "active", "paused", "user_takeover"]);
    if (error) throw new Error(`Failed to check computer quota: ${error.message}`);
    if ((count ?? 0) >= MAX_CONCURRENT_PER_WORKSPACE) {
      throw new Error(
        `Concurrent cloud computer limit (${MAX_CONCURRENT_PER_WORKSPACE}) reached for workspace.`
      );
    }
  }

  const controlToken = crypto.randomBytes(24).toString("hex");
  const cpuLimit = "1.0";
  const memoryLimitMb = 512;
  const expiresAt = new Date(Date.now() + DEFAULT_TTL_MS).toISOString();

  const args = [
    "run",
    "-d",
    "--rm",
    "--memory",
    `${memoryLimitMb}m`,
    "--cpus",
    cpuLimit,
    "--pids-limit",
    "128",
    "--security-opt",
    "no-new-privileges:true",
    "-p",
    "127.0.0.1:0:6080",
    "-p",
    "127.0.0.1:0:7070",
    "-e",
    "DISPLAY=:99",
    "-e",
    `KOLLITE_COMPUTER_TOKEN=${controlToken}`,
    "--label",
    "kollite.managed=true",
    "--label",
    `kollite.workspace=${tenant.workspaceId}`,
    "--label",
    `kollite.user=${tenant.userId}`,
    IMAGE_NAME
  ];

  const { stdout } = await execFileAsync("docker", args, { timeout: 20_000 });
  const containerId = stdout.trim();
  if (!containerId) {
    throw new Error("Docker returned empty container ID.");
  }

  try {
    const [vncPort, controlPort] = await Promise.all([
      dockerPort(containerId, 6080),
      dockerPort(containerId, 7070)
    ]);
    await waitForContainerHealth(controlPort, vncPort);
    sessionControlTokens.set(containerId, controlToken);
    return {
      containerId,
      vncPort,
      controlPort,
      controlToken,
      cpuLimit,
      memoryLimitMb,
      expiresAt
    };
  } catch (err) {
    await terminateIsolatedContainer(containerId).catch(() => {});
    throw err;
  }
}

export async function dispatchToIsolatedContainer(
  controlPort: number,
  containerId: string,
  action: unknown
): Promise<{ ok: boolean; error?: string }> {
  const token = sessionControlTokens.get(containerId);
  try {
    const res = await fetch(`http://127.0.0.1:${controlPort}/action`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { "x-kollite-computer-token": token } : {})
      },
      body: JSON.stringify(action),
      signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) {
      return { ok: false, error: `Container returned HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Dispatch failed" };
  }
}

export async function isContainerRunning(containerId: string): Promise<boolean> {
  try {
    const { stdout } = await execFileAsync("docker", [
      "inspect",
      "-f",
      "{{.State.Running}}",
      containerId
    ]);
    return stdout.trim() === "true";
  } catch {
    return false;
  }
}

export async function terminateIsolatedContainer(containerId: string): Promise<void> {
  sessionControlTokens.delete(containerId);
  await execFileAsync("docker", ["rm", "-f", containerId], { timeout: 10_000 }).catch(() => {});
}
