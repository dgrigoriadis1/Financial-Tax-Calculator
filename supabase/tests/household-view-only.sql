-- Access test for "look only" members of a shared budget. Runs inside a
-- transaction and rolls back, so it leaves nothing behind. Expected results
-- are in the labels.
begin;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'a@test.invalid'),
  ('00000000-0000-0000-0000-0000000000b2', 'b@test.invalid');
set local role authenticated;
create temp table r (k text, v text) on commit drop;

-- A starts a household, B joins.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select public.create_household('A');
select public.create_household_invite(repeat('ab', 32));
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
select public.join_household(repeat('ab', 32), 'B');
insert into r select 'b joins able to change (true)', can_edit::text from public.household_members where user_id = '00000000-0000-0000-0000-0000000000b2';

-- A switches B to look only.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select public.set_member_can_edit('00000000-0000-0000-0000-0000000000b2', false);
do $$ begin perform public.set_member_can_edit('00000000-0000-0000-0000-0000000000a1', false); insert into r values ('a drops the last editor (someone must keep it up)', 'allowed');
exception when others then insert into r values ('a drops the last editor (someone must keep it up)', sqlerrm); end $$;

-- B can still read, but not change the items, switch themselves back or invite.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
insert into r select 'b reads (1)', count(*)::text from public.households;
with u as (update public.households set data = '{"x":1}'::jsonb returning 1) insert into r select 'b changes items (0)', count(*)::text from u;
do $$ begin perform public.set_member_can_edit('00000000-0000-0000-0000-0000000000b2', true); insert into r values ('b switches self back (not allowed)', 'allowed');
exception when others then insert into r values ('b switches self back (not allowed)', sqlerrm); end $$;
do $$ begin update public.household_members set can_edit = true; insert into r values ('b edits column (permission denied)', 'allowed');
exception when others then insert into r values ('b edits column (permission denied)', sqlerrm); end $$;
do $$ begin perform public.create_household_invite(repeat('ef', 32)); insert into r values ('b invites (not allowed)', 'allowed');
exception when others then insert into r values ('b invites (not allowed)', sqlerrm); end $$;
update public.household_members set nickname = 'Bee' where user_id = '00000000-0000-0000-0000-0000000000b2';
insert into r select 'b renames self (Bee)', nickname from public.household_members where user_id = '00000000-0000-0000-0000-0000000000b2';

-- A can still change the items.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
with u as (update public.households set data = '{"x":2}'::jsonb returning 1) insert into r select 'a changes items (1)', count(*)::text from u;

-- A leaves; B takes over.
select public.leave_household();
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
insert into r select 'b takes over (true)', can_edit::text from public.household_members where user_id = '00000000-0000-0000-0000-0000000000b2';
with u as (update public.households set data = '{"x":3}'::jsonb returning 1) insert into r select 'b changes items now (1)', count(*)::text from u;
select public.leave_household();
reset role;
select * from r;
rollback;
