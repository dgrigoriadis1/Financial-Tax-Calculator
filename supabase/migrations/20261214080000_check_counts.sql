-- How many checks run, and whether people found the result useful. Anonymous:
-- no user id, no amounts, no time of day, only which tool, what happened, the
-- language and the date. A check is counted only when the person ticked
-- "Count my checks"; a useful or not-useful answer is sent only when they tap it.
-- Anyone may add a count; nobody can read counts back through the app (the team
-- reads totals in the Supabase dashboard or with supabase/queries/check-counts.sql).
-- anna:anonymous-counts check_counts
create table public.check_counts (
  id bigint generated always as identity primary key,
  tool text not null check (tool in ('money_check', 'tax', 'cards', 'benefits')),
  event text not null check (event in ('result', 'useful', 'not_useful')),
  locale text not null check (locale in ('en', 'fr')),
  day date not null default current_date
);

alter table public.check_counts enable row level security;

create policy "check counts: anyone can add one for today" on public.check_counts
  for insert to anon, authenticated
  with check (day = current_date);

-- Only these three columns can be sent; the date is always the server's.
revoke all on public.check_counts from anon, authenticated;
grant insert (tool, event, locale) on public.check_counts to anon, authenticated;
