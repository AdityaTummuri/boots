-- Leeway cloud sync. Run once in Supabase: SQL Editor → paste → Run.
-- The table is named after the app's first name, Boots. Keep it: installed copies sync to this name.
create table if not exists public.boots_data (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.boots_data enable row level security;
drop policy if exists "own data" on public.boots_data;
create policy "own data" on public.boots_data for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.boots_data from anon;
grant select, insert, update, delete on public.boots_data to authenticated;
