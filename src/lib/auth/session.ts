import { cookies, headers } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";
import { createSupabaseServerClient, createSupabaseUserClient } from "@/lib/supabase/server";
import type { TenantContext } from "@/lib/contracts/execution";
import { DEFAULT_TENANT } from "@/lib/runtime/store";

export type WorkspaceRole = "owner" | "editor" | "reviewer";

export interface AuthenticatedSession {
  userId: string;
  email: string;
  workspaceId: string;
  role: WorkspaceRole;
  tenant: TenantContext;
  supabase: SupabaseClient;
  isDevFallback: boolean;
}

export class AuthError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode: 401 | 403 = 401) {
    super(message);
    this.name = "AuthError";
    this.statusCode = statusCode;
  }
}

export async function ensureUserWorkspace(
  supabase: SupabaseClient,
  userId: string,
  requestedWorkspaceId?: string | null
): Promise<{ workspaceId: string; role: WorkspaceRole }> {
  const { data: memberships, error: memErr } = await supabase
    .from("workspace_members")
    .select("workspace_id, role")
    .eq("user_id", userId);

  if (memErr) {
    throw new Error(`Failed to verify workspace membership: ${memErr.message}`);
  }

  if (memberships && memberships.length > 0) {
    if (requestedWorkspaceId) {
      const match = memberships.find((m) => m.workspace_id === requestedWorkspaceId);
      if (!match) {
        throw new AuthError("Forbidden: not a member of the requested workspace.", 403);
      }
      return { workspaceId: match.workspace_id, role: match.role as WorkspaceRole };
    }
    return {
      workspaceId: memberships[0]!.workspace_id,
      role: memberships[0]!.role as WorkspaceRole
    };
  }

  // First-time user: create personal workspace and owner membership under RLS
  const { data: ws, error: wsErr } = await supabase
    .from("workspaces")
    .insert({ name: "Personal Workspace", owner_user_id: userId })
    .select("id")
    .single();

  if (wsErr || !ws) {
    throw new Error(`Failed to create initial workspace: ${wsErr?.message ?? "unknown error"}`);
  }

  const { error: joinErr } = await supabase
    .from("workspace_members")
    .insert({ workspace_id: ws.id, user_id: userId, role: "owner" });

  if (joinErr) {
    throw new Error(`Failed to assign workspace owner role: ${joinErr.message}`);
  }

  return { workspaceId: ws.id, role: "owner" };
}

export async function requireAuthenticatedSession(
  allowedRoles?: WorkspaceRole[]
): Promise<AuthenticatedSession> {
  const { isSupabaseConfigured } = getPublicEnv();
  if (!isSupabaseConfigured) {
    if (process.env.NODE_ENV === "production") {
      throw new AuthError("Authentication service is not configured.", 401);
    }
    return {
      userId: DEFAULT_TENANT.userId,
      email: "dev@kollite.local",
      workspaceId: DEFAULT_TENANT.workspaceId,
      role: "owner",
      tenant: DEFAULT_TENANT,
      supabase: null as unknown as SupabaseClient,
      isDevFallback: true
    };
  }

  const hdrs = await headers();
  const authHeader = hdrs.get("authorization");
  const requestedWs = hdrs.get("x-workspace-id") ?? (await cookies()).get("kollite_workspace_id")?.value;

  let supabase: SupabaseClient;
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    supabase = createSupabaseUserClient(token);
  } else {
    const serverClient = await createSupabaseServerClient();
    if (!serverClient) throw new AuthError("Authentication required.", 401);
    supabase = serverClient;
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new AuthError("Authentication required.", 401);
  }

  const { workspaceId, role } = await ensureUserWorkspace(supabase, data.user.id, requestedWs);
  if (allowedRoles && !allowedRoles.includes(role)) {
    throw new AuthError(`Forbidden: requires role ${allowedRoles.join(" or ")}.`, 403);
  }

  return {
    userId: data.user.id,
    email: data.user.email ?? "",
    workspaceId,
    role,
    tenant: { workspaceId, userId: data.user.id },
    supabase,
    isDevFallback: false
  };
}
