-- KOLLITE Phase 5 Migration: Persistent Mascot Color Preferences per User

create table if not exists public.user_preferences (
  user_id uuid primary key,
  beans_color_variant text not null default 'original-teal' check (
    beans_color_variant in (
      'original-teal',
      'emerald-green',
      'ocean-blue',
      'royal-purple',
      'amber-gold',
      'rose-pink',
      'lavender',
      'midnight-graphite'
    )
  ),
  spirit_color_variant text not null default 'aqua-cyan' check (
    spirit_color_variant in (
      'aqua-cyan',
      'ocean-blue',
      'royal-purple',
      'mint-teal',
      'rose-pink',
      'golden-yellow'
    )
  ),
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

create policy "Users manage their own mascot preferences"
  on public.user_preferences for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

INSERT INTO supabase_migrations.schema_migrations (version, name)
VALUES ('0005', 'user_preferences')
ON CONFLICT (version) DO NOTHING;
