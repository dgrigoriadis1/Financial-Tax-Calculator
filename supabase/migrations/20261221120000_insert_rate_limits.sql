-- Rate limits on the two tables anyone can write to (security launch list item 10,
-- Dimitri, Dec 21, 2026). The publishable key lets a script insert straight into
-- these tables, so the limit lives in the database, not only in the app.
-- feedback: at most 30 messages in any 10 minutes across everyone, and 5 per
-- signed-in person. check_counts: at most 20,000 counts a day (no time of day is
-- stored, by design, so the cap is daily).

create function public.feedback_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.feedback where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'feedback rate limit' using errcode = 'P0001';
  end if;
  if new.user_id is not null and (
    select count(*) from public.feedback
    where user_id = new.user_id and created_at > now() - interval '10 minutes'
  ) >= 5 then
    raise exception 'feedback rate limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger feedback_rate_limit
  before insert on public.feedback
  for each row execute function public.feedback_rate_limit();

create function public.check_counts_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.check_counts where day = current_date) >= 20000 then
    raise exception 'check counts rate limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger check_counts_rate_limit
  before insert on public.check_counts
  for each row execute function public.check_counts_rate_limit();

-- Trigger functions only; nobody calls them directly.
revoke all on function public.feedback_rate_limit() from public, anon, authenticated;
revoke all on function public.check_counts_rate_limit() from public, anon, authenticated;

create index if not exists feedback_created_at_idx on public.feedback (created_at);
create index if not exists check_counts_day_idx on public.check_counts (day);
