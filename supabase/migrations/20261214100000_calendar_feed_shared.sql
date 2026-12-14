-- The private calendar feed also shows the person's share of a shared budget
-- (backlog 12). Same rules as calendar_feed_details: the calendar app has no
-- sign-in, so the exact 64-hex token is the only way in, and the answer is
-- only about that token's owner: their saved details, their household's
-- shared items and the member ids needed to work out their share.
create or replace function public.calendar_feed(feed_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'details', p.details,
    'me', f.user_id,
    'shared', h.data,
    'members', (
      select coalesce(jsonb_agg(m2.user_id order by m2.joined_at), '[]'::jsonb)
      from public.household_members m2
      where m2.household_id = m.household_id
    )
  )
  from public.calendar_feeds f
  join public.profiles p on p.id = f.user_id
  left join public.household_members m on m.user_id = f.user_id
  left join public.households h on h.id = m.household_id
  where feed_token ~ '^[a-f0-9]{64}$' and f.token = feed_token
$$;

revoke all on function public.calendar_feed(text) from public;
-- Only the feed route calls this, with the publishable key and no session
-- (the anon role); intended, as for the function it replaces.
grant execute on function public.calendar_feed(text) to anon;
revoke execute on function public.calendar_feed(text) from authenticated;

-- Replaced by calendar_feed above.
drop function if exists public.calendar_feed_details(text);
