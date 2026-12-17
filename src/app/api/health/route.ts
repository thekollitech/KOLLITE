import { NextResponse } from "next/server";
import { getPublicEnv } from "@/lib/env";

export async function GET() {
  const { isSupabaseConfigured } = getPublicEnv();
  return NextResponse.json({
    status: "ok",
    product: "KOLLITE",
    capabilities: {
      beans: "persistent_agents",
      spirit: "computer_use"
    },
    runtime: typeof (globalThis as { WebSocketPair?: unknown }).WebSocketPair !== "undefined"
      ? "cloudflare_workers"
      : "node",
    supabaseConfigured: isSupabaseConfigured,
    openaiEnabled: process.env.OPENAI_ENABLED === "true",
    hostedBackendConfigured: Boolean(process.env.KOLLITE_BACKEND_URL),
    timestamp: new Date().toISOString()
  });
}
