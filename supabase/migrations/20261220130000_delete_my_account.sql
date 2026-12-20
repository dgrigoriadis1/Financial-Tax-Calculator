-- Delete my account (Dimitri approved, Dec 20, 2026: "Add it").
-- Deletes only the signed-in person's own account. Leaving their shared budget
-- first keeps the household rules (the last member out deletes it; someone
-- always keeps edit rights). Deleting the auth user then removes every row
-- that belongs to them: profile, saved estimates, calendar link, household
-- membership, invites they made and the security log (all ON DELETE CASCADE).
-- Feedback they sent stays, with the link to them removed (ON DELETE SET NULL).
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'not signed in';
  end if;
  perform public.leave_household();
  delete from auth.users where id = me;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
