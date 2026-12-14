-- Access test for the shared budget tables. Runs inside a transaction and
-- rolls back, so it leaves nothing behind. Expected results are in comments.
begin;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'a@test.invalid'),
  ('00000000-0000-0000-0000-0000000000b2', 'b@test.invalid'),
  ('00000000-0000-0000-0000-0000000000c3', 'c@test.invalid');
set local role authenticated;
create temp table r (k text, v text) on commit drop;

-- A starts a household and makes an invite.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select public.create_household('A');
select public.create_household_invite(repeat('cd', 32));

-- C, an outsider, sees nothing and can't change anything.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
insert into r select 'c sees households (0)', count(*)::text from public.households;
with u as (update public.households set data = '{"x":1}'::jsonb returning 1) insert into r select 'c updated (0)', count(*)::text from u;

-- B joins with the link; the link then stops working.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
select public.join_household(repeat('cd', 32), 'B');
insert into r select 'b sees members (2)', count(*)::text from public.household_members;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
do $$ begin perform public.join_household(repeat('cd', 32), 'C'); insert into r values ('c reuses link (invite not valid)', 'joined');
exception when others then insert into r values ('c reuses link (invite not valid)', sqlerrm); end $$;
do $$ begin update public.household_members set household_id = household_id; insert into r values ('c moves a member (permission denied)', 'allowed');
exception when others then insert into r values ('c moves a member (permission denied)', sqlerrm); end $$;

-- Both leave; the household is deleted with the last one.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
select public.leave_household();
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select public.leave_household();
reset role;
insert into r select 'households left (0)', count(*)::text from public.households where created_at > now() - interval '1 minute';
select * from r;
rollback;
