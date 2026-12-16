import { SAMPLE_WORKSPACE_OVERVIEW } from "@/data/sample-workspace";
import { getPublicEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { WorkspaceOverviewData } from "@/types/charja";

/**
 * Fetches overview workspace data on the server.
 * Falls back cleanly to clearly tagged sample data until Supabase tables are provisioned.
 */
export async function getWorkspaceOverview(): Promise<WorkspaceOverviewData> {
  const { isSupabaseConfigured } = getPublicEnv();

  if (!isSupabaseConfigured) {
    return {
      ...SAMPLE_WORKSPACE_OVERVIEW,
      supabaseConfigured: false
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ...SAMPLE_WORKSPACE_OVERVIEW,
      supabaseConfigured: false
    };
  }

  // TODO(Phase 2): Replace sample fallback with live Supabase PostgreSQL queries
  // (agents, work_tasks, conversations, approvals, deliverables, usage_metrics)
  // once migrations and RLS policies are applied.
  return {
    ...SAMPLE_WORKSPACE_OVERVIEW,
    supabaseConfigured: true
  };
}
