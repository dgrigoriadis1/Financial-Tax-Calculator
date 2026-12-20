-- Security log (SOC 2 CC7 / ISO 27001 logging, Law 25 accountability):
-- one row per account event, written by the signed-in person's own session.
-- No amounts, no profile details, no free text: only which event and when.
-- People can read their own rows and add new ones; nobody can change or delete
-- them through the app. Rows go with the account (on delete cascade).
create table if not exists public.audit_events (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  event text not null check (event in (
    'sign_in', 'sign_out', 'household_created', 'household_joined', 'household_left',
    'invite_created', 'member_access_changed', 'worth_shared', 'worth_unshared',
    'calendar_link_created', 'calendar_link_turned_off'
  )),
  created_at timestamptz not null default now()
);

create index if not exists audit_events_user_time on public.audit_events (user_id, created_at desc);

alter table public.audit_events enable row level security;

create policy "audit events: read own" on public.audit_events
  for select to authenticated using (user_id = (select auth.uid()));

create policy "audit events: add own" on public.audit_events
  for insert to authenticated with check (user_id = (select auth.uid()));

revoke update, delete on public.audit_events from anon, authenticated;
revoke all on public.audit_events from anon;
