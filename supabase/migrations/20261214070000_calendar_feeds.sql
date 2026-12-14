-- Private calendar feed (backlog 8c, Dimitri said "Add both", Dec 14, 2026).
-- Each signed-in person can have one secret link that a calendar app
-- subscribes to. The token is random, only its owner can see or change their
-- row, and deleting the row turns the link off at once.
create table public.calendar_feeds (
  user_id uuid primary key references auth.users (id) on delete cascade,
  token text not null unique check (token ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now()
);

alter table public.calendar_feeds enable row level security;

create policy "Own calendar feed: read" on public.calendar_feeds
  for select using (auth.uid() = user_id);
create policy "Own calendar feed: create" on public.calendar_feeds
  for insert with check (auth.uid() = user_id);
create policy "Own calendar feed: change" on public.calendar_feeds
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Own calendar feed: turn off" on public.calendar_feeds
  for delete using (auth.uid() = user_id);

-- The calendar app has no sign-in, so the feed route asks for the profile by
-- token. This function returns only the saved details for an exact token
-- match, and nothing else, so the token is the only way in.
create or replace function public.calendar_feed_details(feed_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select p.details
  from public.calendar_feeds f
  join public.profiles p on p.id = f.user_id
  where feed_token ~ '^[a-f0-9]{64}$' and f.token = feed_token
$$;

revoke all on function public.calendar_feed_details(text) from public;
-- Only the feed route calls this, with the publishable key and no session
-- (the anon role). The Supabase advisor flags any anon security definer
-- function; this one is intended: it answers only for an exact 64-hex token.
grant execute on function public.calendar_feed_details(text) to anon;
revoke execute on function public.calendar_feed_details(text) from authenticated;
