-- KOLLITE Phase 2 Migration: Workspace Membership, Tenant RLS Policies, and pgvector RPC

create table if not exists public.workspace_members (
  workspace_id uuid not null,
  user_id uuid not null,
  role text not null check (role in ('owner', 'editor', 'reviewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

alter table public.workspace_members enable row level security;

create policy "Users see their own memberships"
  on public.workspace_members for select
  using (auth.uid() = user_id);

-- Helper function: checks if current authenticated user belongs to workspace
create or replace function public.is_workspace_member(ws_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = ws_id and user_id = auth.uid()
  );
$$;

-- Tenant-isolated RLS policies for core tables
create policy "Workspace isolation on agents"
  on public.agents for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "Workspace isolation on responsibilities"
  on public.agent_responsibilities for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "Workspace & user isolation on memory"
  on public.agent_memory for all
  using (
    public.is_workspace_member(workspace_id)
    and (scope <> 'user' or user_id = auth.uid())
  )
  with check (
    public.is_workspace_member(workspace_id)
    and (scope <> 'user' or user_id = auth.uid())
  );

create policy "Workspace isolation on tasks"
  on public.tasks for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "Workspace isolation on approvals"
  on public.approval_requests for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "Workspace isolation on computer_sessions"
  on public.computer_sessions for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "Workspace isolation on browser_sessions"
  on public.browser_sessions for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "Workspace isolation on usage_records"
  on public.usage_records for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

-- pgvector semantic memory search RPC
create or replace function public.match_agent_memory(
  query_embedding vector(1536),
  target_workspace_id uuid,
  match_count int default 8
)
returns table (
  id uuid,
  scope text,
  kind text,
  content text,
  provenance text,
  verified boolean,
  similarity float
)
language sql
stable
as $$
  select
    m.id,
    m.scope,
    m.kind,
    m.content,
    m.provenance,
    m.verified,
    1 - (m.embedding <=> query_embedding) as similarity
  from public.agent_memory m
  where m.workspace_id = target_workspace_id
    and m.embedding is not null
    and (m.scope <> 'user' or m.user_id = auth.uid())
  order by m.embedding <=> query_embedding
  limit match_count;
$$;
