-- KOLLITE Phase 4 Migration: Browser Session Lifecycle & Isolated Cloud Computer Metadata

alter table public.browser_sessions
  drop constraint if exists browser_sessions_status_check;

alter table public.browser_sessions
  add constraint browser_sessions_status_check
  check (status in ('active', 'paused_for_login', 'paused_for_approval', 'user_takeover', 'orphaned', 'expired', 'ended'));

alter table public.browser_sessions add column if not exists title text;
alter table public.browser_sessions add column if not exists last_activity_at timestamptz not null default now();
alter table public.browser_sessions add column if not exists expires_at timestamptz;
alter table public.browser_sessions add column if not exists recovery_metadata jsonb not null default '{}'::jsonb;

create index if not exists idx_browser_sessions_workspace on public.browser_sessions(workspace_id, status, last_activity_at desc);

alter table public.computer_sessions
  drop constraint if exists computer_sessions_status_check;

alter table public.computer_sessions
  add constraint computer_sessions_status_check
  check (status in ('requesting_permissions', 'provisioning', 'active', 'paused', 'user_takeover', 'orphaned', 'expired', 'terminated'));

alter table public.computer_sessions add column if not exists container_id text;
alter table public.computer_sessions add column if not exists vnc_port int;
alter table public.computer_sessions add column if not exists control_port int;
alter table public.computer_sessions add column if not exists cpu_limit text default '1.0';
alter table public.computer_sessions add column if not exists memory_limit_mb int default 512;
alter table public.computer_sessions add column if not exists expires_at timestamptz;
alter table public.computer_sessions add column if not exists last_activity_at timestamptz not null default now();

INSERT INTO supabase_migrations.schema_migrations (version, name)
VALUES ('0004', 'browser_and_computer_isolation')
ON CONFLICT (version) DO NOTHING;
