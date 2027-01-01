-- =====================================================================
-- Zənciri Qırma 2027 — Supabase schema (idempotent: safe to run many times)
-- Run in: Supabase Dashboard → SQL Editor → New query → Run
-- Model: every row is owned by one auth user (user_id). RLS guarantees a user can only
-- ever see or change their own rows. Deleted chains are soft-deleted (is_deleted = true)
-- so deletions propagate to other devices.
--   updated_at : set by the CLIENT, used for last-write-wins conflict resolution
--   synced_at  : set by the SERVER (trigger), used for reliable delta pulls
-- =====================================================================

-- ---------- Tables ----------
create table if not exists public.user_preferences (
  user_id         uuid primary key references auth.users (id) on delete cascade,
  language        text not null default 'az' check (language in ('az', 'en')),
  active_chain_id text,
  updated_at      timestamptz not null default now(),
  synced_at       timestamptz not null default now()
);

create table if not exists public.chains (
  user_id             uuid not null references auth.users (id) on delete cascade,
  id                  text not null check (char_length(id) between 1 and 80),
  title               text not null default '' check (char_length(title) <= 200),
  prompt_question     text not null default '' check (char_length(prompt_question) <= 400),
  period_label        text not null default '' check (char_length(period_label) <= 200),
  title_key           text,
  prompt_question_key text,
  period_label_key    text,
  is_default          boolean not null default false,
  is_deleted          boolean not null default false,
  archived            boolean not null default false,
  start_date          date not null,
  total_weeks         integer not null check (total_weeks between 1 and 156),
  min_days_per_week   integer not null default 4 check (min_days_per_week between 1 and 7),
  color               text not null default '#D97706' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  answers             jsonb not null default '{"left":"","right":""}'::jsonb,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  synced_at           timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.chain_weeks (
  user_id     uuid not null,
  chain_id    text not null,
  week_number integer not null check (week_number between 1 and 156),
  days        jsonb not null default '[false,false,false,false,false,false,false]'::jsonb
              check (jsonb_typeof(days) = 'array' and jsonb_array_length(days) = 7),
  notes       jsonb not null default '{}'::jsonb,
  todos       jsonb not null default '[]'::jsonb,   -- extension point for the future To-Do module
  updated_at  timestamptz not null default now(),
  synced_at   timestamptz not null default now(),
  primary key (user_id, chain_id, week_number),
  foreign key (user_id, chain_id) references public.chains (user_id, id) on delete cascade
);

-- ---------- Indexes ----------
create index if not exists chains_user_synced_idx      on public.chains (user_id, synced_at);
create index if not exists chain_weeks_user_synced_idx on public.chain_weeks (user_id, synced_at);
create index if not exists chain_weeks_chain_idx       on public.chain_weeks (user_id, chain_id);

-- ---------- Server-side synced_at trigger ----------
create or replace function public.set_synced_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.synced_at := now();
  return new;
end;
$$;

drop trigger if exists user_preferences_set_synced_at on public.user_preferences;
create trigger user_preferences_set_synced_at before insert or update on public.user_preferences
  for each row execute function public.set_synced_at();

drop trigger if exists chains_set_synced_at on public.chains;
create trigger chains_set_synced_at before insert or update on public.chains
  for each row execute function public.set_synced_at();

drop trigger if exists chain_weeks_set_synced_at on public.chain_weeks;
create trigger chain_weeks_set_synced_at before insert or update on public.chain_weeks
  for each row execute function public.set_synced_at();

-- ---------- Privileges: no anonymous access at all ----------
revoke all on public.user_preferences, public.chains, public.chain_weeks from anon;
grant select, insert, update, delete on public.user_preferences, public.chains, public.chain_weeks to authenticated;

-- ---------- Row Level Security ----------
alter table public.user_preferences enable row level security;
alter table public.chains           enable row level security;
alter table public.chain_weeks      enable row level security;

-- user_preferences
drop policy if exists "user_preferences_select_own" on public.user_preferences;
drop policy if exists "user_preferences_insert_own" on public.user_preferences;
drop policy if exists "user_preferences_update_own" on public.user_preferences;
drop policy if exists "user_preferences_delete_own" on public.user_preferences;
create policy "user_preferences_select_own" on public.user_preferences for select to authenticated using ((select auth.uid()) = user_id);
create policy "user_preferences_insert_own" on public.user_preferences for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "user_preferences_update_own" on public.user_preferences for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "user_preferences_delete_own" on public.user_preferences for delete to authenticated using ((select auth.uid()) = user_id);

-- chains
drop policy if exists "chains_select_own" on public.chains;
drop policy if exists "chains_insert_own" on public.chains;
drop policy if exists "chains_update_own" on public.chains;
drop policy if exists "chains_delete_own" on public.chains;
create policy "chains_select_own" on public.chains for select to authenticated using ((select auth.uid()) = user_id);
create policy "chains_insert_own" on public.chains for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "chains_update_own" on public.chains for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "chains_delete_own" on public.chains for delete to authenticated using ((select auth.uid()) = user_id);

-- chain_weeks
drop policy if exists "chain_weeks_select_own" on public.chain_weeks;
drop policy if exists "chain_weeks_insert_own" on public.chain_weeks;
drop policy if exists "chain_weeks_update_own" on public.chain_weeks;
drop policy if exists "chain_weeks_delete_own" on public.chain_weeks;
create policy "chain_weeks_select_own" on public.chain_weeks for select to authenticated using ((select auth.uid()) = user_id);
create policy "chain_weeks_insert_own" on public.chain_weeks for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "chain_weeks_update_own" on public.chain_weeks for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "chain_weeks_delete_own" on public.chain_weeks for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------- Realtime (cross-device live updates; RLS is enforced on the stream) ----------
do $$
declare t text;
begin
  foreach t in array array['user_preferences', 'chains', 'chain_weeks'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
