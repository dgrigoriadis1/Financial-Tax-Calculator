-- Scheduled deletions from docs/RETENTION.md, approved by Dimitri on Dec 20.
-- Runs once a day at 08:17 UTC (3:17 AM in Toronto and Montréal).
create extension if not exists pg_cron;

create or replace function public.run_retention() returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Invite links: 7 days after they expire.
  delete from public.household_invites where expires_at < now() - interval '7 days';
  -- Security log: 12 months.
  delete from public.audit_events where created_at < now() - interval '12 months';
  -- Feedback: 24 months.
  delete from public.feedback where created_at < now() - interval '24 months';
end; $$;

revoke all on function public.run_retention() from public, anon, authenticated;

select cron.schedule('anna-retention', '17 8 * * *', 'select public.run_retention()');
