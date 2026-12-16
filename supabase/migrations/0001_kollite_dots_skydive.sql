-- KOLLITE Unified Workforce & Computer-Use Schema
-- Phase 1 Migration: 18 core tables, pgvector, indexes, tenant isolation & RLS

create extension if not exists "pgcrypto";
create extension if not exists "vector";

-- 1. Agents (Persistent identity)
create table if not exists public.agents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  owner_user_id uuid not null,
  name text not null,
  avatar_url text,
  core_instructions text not null default '',
  goals jsonb not null default '[]'::jsonb,
  behavior_settings jsonb not null default '{}'::jsonb,
  memory_config jsonb not null default '{"inheritWorkspace": true, "inheritUser": true}'::jsonb,
  permission_scopes jsonb not null default '["read"]'::jsonb,
  custom_rules jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_agents_workspace on public.agents(workspace_id, is_active);

-- 2. Agent Responsibilities (Long-running ongoing work)
create table if not exists public.agent_responsibilities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  user_id uuid not null,
  agent_id uuid not null references public.agents(id) on delete cascade,
  title text not null,
  objective text not null,
  sources jsonb not null default '[]'::jsonb,
  required_integrations jsonb not null default '[]'::jsonb,
  monitoring_conditions jsonb not null default '{}'::jsonb,
  wake_policy text not null default 'agent_decided',
  status text not null default 'active',
  last_evaluated_at timestamptz,
  next_check_at timestamptz,
  findings_summary text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_resp_workspace_agent on public.agent_responsibilities(workspace_id, agent_id, status);

-- 3. Agent Memory (Scoped, provenance-tracked, pgvector-enabled)
create table if not exists public.agent_memory (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  user_id uuid not null,
  agent_id uuid references public.agents(id) on delete cascade,
  responsibility_id uuid references public.agent_responsibilities(id) on delete cascade,
  task_id uuid,
  conversation_id uuid,
  scope text not null check (scope in ('user', 'workspace', 'agent', 'responsibility', 'conversation', 'research_note')),
  kind text not null check (kind in ('fact', 'preference', 'decision', 'temporary_context')),
  content text not null,
  provenance text not null,
  source_uri text,
  verified boolean not null default false,
  embedding vector(1536),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_memory_scope on public.agent_memory(workspace_id, user_id, scope);
create index if not exists idx_memory_agent on public.agent_memory(agent_id) where agent_id is not null;

-- 4. Agent Schedules (One-time, daily, weekly, custom cron, timezone-aware)
create table if not exists public.agent_schedules (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  user_id uuid not null,
  agent_id uuid not null references public.agents(id) on delete cascade,
  responsibility_id uuid references public.agent_responsibilities(id) on delete set null,
  schedule_type text not null check (schedule_type in ('once', 'daily', 'weekly', 'cron', 'conditional')),
  cron_expression text,
  timezone text not null default 'UTC',
  next_run_at timestamptz,
  last_run_at timestamptz,
  is_enabled boolean not null default true,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_schedules_due on public.agent_schedules(is_enabled, next_run_at);

-- 5. Agent Events (Integration events & conditional wake-ups)
create table if not exists public.agent_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  agent_id uuid references public.agents(id) on delete cascade,
  responsibility_id uuid references public.agent_responsibilities(id) on delete cascade,
  event_type text not null,
  source_connection_id uuid,
  payload jsonb not null default '{}'::jsonb,
  processed boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_events_unprocessed on public.agent_events(workspace_id, processed, created_at);

-- 6. Unified Tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  user_id uuid not null,
  parent_task_id uuid references public.tasks(id) on delete cascade,
  responsibility_id uuid references public.agent_responsibilities(id) on delete set null,
  assigned_agent_id uuid references public.agents(id) on delete set null,
  objective text not null,
  instructions text not null default '',
  execution_plan jsonb not null default '[]'::jsonb,
  execution_target text not null default 'agent' check (execution_target in ('agent', 'browser', 'cloud_computer', 'local_windows', 'flow')),
  tool_permissions jsonb not null default '["read"]'::jsonb,
  status text not null default 'draft' check (status in (
    'draft', 'queued', 'planning', 'running', 'waiting_for_input',
    'waiting_for_approval', 'paused', 'resuming', 'completed', 'failed', 'cancelled'
  )),
  progress_percent int not null default 0 check (progress_percent between 0 and 100),
  result_summary jsonb,
  token_usage jsonb not null default '{"promptTokens":0,"completionTokens":0,"costUsd":0}'::jsonb,
  infra_usage jsonb not null default '{"durationMs":0,"computeSeconds":0}'::jsonb,
  idempotency_key text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists idx_tasks_workspace_status on public.tasks(workspace_id, status, created_at desc);
create index if not exists idx_tasks_parent on public.tasks(parent_task_id) where parent_task_id is not null;

-- 7. Task Dependencies
create table if not exists public.task_dependencies (
  task_id uuid not null references public.tasks(id) on delete cascade,
  depends_on_task_id uuid not null references public.tasks(id) on delete cascade,
  primary key (task_id, depends_on_task_id)
);

-- 8. Task Checkpoints (Idempotent recovery)
create table if not exists public.task_checkpoints (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  task_id uuid not null references public.tasks(id) on delete cascade,
  step_index int not null,
  step_title text not null,
  state_snapshot jsonb not null default '{}'::jsonb,
  side_effect_key text,
  status text not null check (status in ('pending', 'running', 'completed', 'failed', 'skipped')),
  created_at timestamptz not null default now()
);
create unique index if not exists idx_checkpoint_side_effect on public.task_checkpoints(task_id, side_effect_key) where side_effect_key is not null;

-- 9. Task Logs
create table if not exists public.task_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  task_id uuid not null references public.tasks(id) on delete cascade,
  level text not null default 'info' check (level in ('debug', 'info', 'warn', 'error')),
  message text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_task_logs_task on public.task_logs(task_id, created_at);

-- 10. Agent Delegations (Parent-child parallel work)
create table if not exists public.agent_delegations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  parent_task_id uuid not null references public.tasks(id) on delete cascade,
  child_task_id uuid not null references public.tasks(id) on delete cascade,
  parent_agent_id uuid references public.agents(id) on delete set null,
  child_agent_id uuid references public.agents(id) on delete set null,
  shared_context_keys jsonb not null default '[]'::jsonb,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

-- 11. Computer Devices (Cloud & Local Windows connectors)
create table if not exists public.computer_devices (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  user_id uuid not null,
  device_name text not null,
  platform text not null check (platform in ('cloud_linux', 'browser_sandbox', 'windows_local')),
  capabilities jsonb not null default '{}'::jsonb,
  last_seen_at timestamptz,
  is_paired boolean not null default false,
  created_at timestamptz not null default now()
);

-- 12. Computer Sessions (Skydive parity)
create table if not exists public.computer_sessions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  user_id uuid not null,
  task_id uuid references public.tasks(id) on delete set null,
  device_id uuid references public.computer_devices(id) on delete set null,
  target text not null check (target in ('cloud_computer', 'browser', 'local_windows')),
  transport_mode text not null check (transport_mode in ('webrtc_live', 'sampled_frames_fallback')),
  status text not null check (status in ('requesting_permissions', 'active', 'paused', 'user_takeover', 'terminated')),
  voice_enabled boolean not null default false,
  annotations jsonb not null default '[]'::jsonb,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
create index if not exists idx_computer_sessions_workspace on public.computer_sessions(workspace_id, status);

-- 13. Browser Sessions
create table if not exists public.browser_sessions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  user_id uuid not null,
  task_id uuid references public.tasks(id) on delete set null,
  allowed_origins jsonb not null default '[]'::jsonb,
  current_url text,
  status text not null check (status in ('active', 'paused_for_login', 'paused_for_approval', 'ended')),
  created_at timestamptz not null default now(),
  ended_at timestamptz
);

-- 14. Tool Connections (Least-privilege app integrations)
create table if not exists public.tool_connections (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  user_id uuid not null,
  provider text not null,
  account_identity text not null,
  granted_scopes jsonb not null default '[]'::jsonb,
  can_read boolean not null default true,
  can_write boolean not null default false,
  access_domain text not null check (access_domain in ('app_integration', 'cloud_computer', 'local_computer')),
  secret_ref text,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

-- 15. Permission Policies
create table if not exists public.permission_policies (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  agent_id uuid references public.agents(id) on delete cascade,
  action_class text not null check (action_class in ('READ', 'LOW_RISK_WRITE', 'EXTERNAL_SIDE_EFFECT')),
  resource_pattern text not null default '*',
  effect text not null check (effect in ('allow', 'require_approval', 'deny')),
  created_at timestamptz not null default now()
);

-- 16. Approval Requests
create table if not exists public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  user_id uuid not null,
  task_id uuid references public.tasks(id) on delete cascade,
  session_id uuid,
  action_class text not null check (action_class in ('READ', 'LOW_RISK_WRITE', 'EXTERNAL_SIDE_EFFECT')),
  action_summary text not null,
  destination text,
  payload_preview jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'denied', 'expired')),
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_approvals_pending on public.approval_requests(workspace_id, status);

-- 17. Execution Artifacts
create table if not exists public.execution_artifacts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  task_id uuid not null references public.tasks(id) on delete cascade,
  title text not null,
  format text not null,
  storage_path text,
  content_preview text,
  created_at timestamptz not null default now()
);

-- 18. Usage Records (Cost & metering)
create table if not exists public.usage_records (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  user_id uuid not null,
  task_id uuid references public.tasks(id) on delete set null,
  provider text not null,
  model_id text not null,
  task_type text not null,
  prompt_tokens int not null default 0,
  completion_tokens int not null default 0,
  compute_ms bigint not null default 0,
  estimated_cost_usd numeric(12, 6) not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_usage_workspace on public.usage_records(workspace_id, created_at desc);

-- Enable Row Level Security across all 18 tables
alter table public.agents enable row level security;
alter table public.agent_responsibilities enable row level security;
alter table public.agent_memory enable row level security;
alter table public.agent_schedules enable row level security;
alter table public.agent_events enable row level security;
alter table public.tasks enable row level security;
alter table public.task_dependencies enable row level security;
alter table public.task_checkpoints enable row level security;
alter table public.task_logs enable row level security;
alter table public.agent_delegations enable row level security;
alter table public.computer_devices enable row level security;
alter table public.computer_sessions enable row level security;
alter table public.browser_sessions enable row level security;
alter table public.tool_connections enable row level security;
alter table public.permission_policies enable row level security;
alter table public.approval_requests enable row level security;
alter table public.execution_artifacts enable row level security;
alter table public.usage_records enable row level security;
