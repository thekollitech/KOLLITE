-- KOLLITE Phase 3 Migration: Workspaces, Conversations, Audit Logs, Usage Extensions, and Complete RLS

-- 1. Workspaces
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_user_id uuid not null,
  created_at timestamptz not null default now()
);
alter table public.workspaces enable row level security;

create policy "Members can view their workspaces"
  on public.workspaces for select
  using (owner_user_id = auth.uid() or public.is_workspace_member(id));

create policy "Users can create workspaces they own"
  on public.workspaces for insert
  with check (owner_user_id = auth.uid());

create policy "Owners can update their workspaces"
  on public.workspaces for update
  using (owner_user_id = auth.uid())
  with check (owner_user_id = auth.uid());

-- Role helper for owner / editor / reviewer checks
create or replace function public.has_workspace_role(ws_id uuid, allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = ws_id
      and user_id = auth.uid()
      and role = any(allowed_roles)
  );
$$;

-- Allow workspace owners to add/update/remove members, and creators to add themselves as owner
create policy "Owners or self-creator can insert workspace_members"
  on public.workspace_members for insert
  with check (
    (user_id = auth.uid() and role = 'owner' and exists (
      select 1 from public.workspaces w where w.id = workspace_id and w.owner_user_id = auth.uid()
    ))
    or public.has_workspace_role(workspace_id, array['owner'])
  );

create policy "Owners can update workspace_members"
  on public.workspace_members for update
  using (public.has_workspace_role(workspace_id, array['owner']))
  with check (public.has_workspace_role(workspace_id, array['owner']));

create policy "Owners can delete workspace_members"
  on public.workspace_members for delete
  using (public.has_workspace_role(workspace_id, array['owner']));

-- 2. Conversations & Conversation Messages
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null,
  agent_id uuid references public.agents(id) on delete set null,
  title text not null default 'New Conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_conversations_workspace on public.conversations(workspace_id, updated_at desc);
alter table public.conversations enable row level security;

create policy "Workspace isolation on conversations"
  on public.conversations for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create table if not exists public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  model_id text,
  response_id text,
  created_at timestamptz not null default now()
);
create index if not exists idx_conv_messages_conv on public.conversation_messages(conversation_id, created_at asc);
alter table public.conversation_messages enable row level security;

create policy "Workspace isolation on conversation_messages"
  on public.conversation_messages for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

-- 3. Audit Logs for sensitive actions
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null,
  action text not null,
  resource_type text not null,
  resource_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_logs_workspace on public.audit_logs(workspace_id, created_at desc);
alter table public.audit_logs enable row level security;

create policy "Workspace members can read audit_logs"
  on public.audit_logs for select
  using (public.is_workspace_member(workspace_id));

create policy "Workspace members can insert own audit_logs"
  on public.audit_logs for insert
  with check (public.is_workspace_member(workspace_id) and user_id = auth.uid());

-- 4. Extend usage_records for OpenAI Responses API & cost metering
alter table public.usage_records add column if not exists agent_id uuid references public.agents(id) on delete set null;
alter table public.usage_records add column if not exists execution_id text;
alter table public.usage_records add column if not exists response_id text;
alter table public.usage_records add column if not exists cached_input_tokens int not null default 0;
alter table public.usage_records add column if not exists status text not null default 'success';
alter table public.usage_records add column if not exists error_code text;
alter table public.usage_records add column if not exists pricing_version text;

-- 5. Complete RLS policies for all remaining tenant-owned tables from 0001
create policy "Workspace isolation on agent_schedules"
  on public.agent_schedules for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "Workspace isolation on agent_events"
  on public.agent_events for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "Workspace isolation on task_dependencies"
  on public.task_dependencies for all
  using (
    exists (
      select 1 from public.tasks t
      where t.id = task_id and public.is_workspace_member(t.workspace_id)
    )
  )
  with check (
    exists (
      select 1 from public.tasks t
      where t.id = task_id and public.is_workspace_member(t.workspace_id)
    )
  );

create policy "Workspace isolation on task_checkpoints"
  on public.task_checkpoints for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "Workspace isolation on task_logs"
  on public.task_logs for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "Workspace isolation on agent_delegations"
  on public.agent_delegations for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "Workspace isolation on computer_devices"
  on public.computer_devices for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "Workspace isolation on tool_connections"
  on public.tool_connections for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "Workspace isolation on permission_policies"
  on public.permission_policies for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "Workspace isolation on execution_artifacts"
  on public.execution_artifacts for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
