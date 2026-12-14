-- Anna initial schema: user profiles and saved tax estimates.
-- Every table has row-level security on. A signed-in person can only ever
-- see and change their own rows; signed-out visitors can see nothing.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  locale text not null default 'en' check (locale in ('en', 'fr')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles: read own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: update own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Create a profile automatically when someone signs up.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.tax_scenarios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  tax_year smallint not null check (tax_year between 2020 and 2100),
  province text not null check (province in ('QC','ON','BC','AB','MB','SK','NS','NB','PE','NL')),
  inputs jsonb not null,
  result jsonb not null,
  created_at timestamptz not null default now()
);

create index tax_scenarios_user_created_idx on public.tax_scenarios (user_id, created_at desc);

alter table public.tax_scenarios enable row level security;

create policy "tax_scenarios: read own" on public.tax_scenarios
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "tax_scenarios: insert own" on public.tax_scenarios
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "tax_scenarios: delete own" on public.tax_scenarios
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.profiles, public.tax_scenarios from anon;
