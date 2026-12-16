import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, requireAuthenticatedSession } from "@/lib/auth/session";
import { MemoryKindSchema, MemoryScopeSchema } from "@/lib/contracts/execution";
import { retrieveRelevantMemory, saveMemory } from "@/lib/execution/engine";
import { saveMemoryInSupabase } from "@/lib/persistence/supabase-repository";

const addMemorySchema = z.object({
  scope: MemoryScopeSchema.default("workspace"),
  kind: MemoryKindSchema.default("preference"),
  content: z.string().trim().min(2),
  provenance: z.string().trim().default("Workspace owner"),
  agentId: z.string().optional(),
  verified: z.boolean().optional()
});

export async function GET(req: Request) {
  try {
    const session = await requireAuthenticatedSession();
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q") ?? "";
    const agentId = searchParams.get("agentId") ?? undefined;

    if (!session.isDevFallback) {
      let q = session.supabase
        .from("agent_memory")
        .select("*")
        .eq("workspace_id", session.workspaceId)
        .order("created_at", { ascending: false });
      if (agentId) q = q.eq("agent_id", agentId);
      if (query) q = q.ilike("content", `%${query}%`);
      const { data, error } = await q;
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ backend: "supabase_postgres", memories: data ?? [] });
    }

    const memories = retrieveRelevantMemory(session.tenant, query, agentId);
    return NextResponse.json({ backend: "local_dev_json_fallback", memories });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load memory" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuthenticatedSession(["owner", "editor"]);
    const body = await req.json();
    const parsed = addMemorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid memory payload" }, { status: 400 });
    }

    if (!session.isDevFallback) {
      const record = await saveMemoryInSupabase(session.supabase, session.tenant, parsed.data);
      return NextResponse.json({ memory: record });
    }

    const record = saveMemory(session.tenant, parsed.data);
    return NextResponse.json({ memory: record });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed" },
      { status: 500 }
    );
  }
}
