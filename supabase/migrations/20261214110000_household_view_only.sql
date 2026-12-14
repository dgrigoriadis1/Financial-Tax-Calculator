-- Shared budget: "one person keeps it up, the other just looks" (strategy B6).
-- Each member either can change the shared items or can only look at them.
-- Everyone who joins can change them at first; a member who can change them
-- can switch anyone (themselves included) to "look only" and back, as long as
-- at least one person can still change them. Only people who can change the
-- shared items can make invite links. If the last person who can change them
-- leaves, the person who joined first takes over.

alter table public.household_members add column can_edit boolean not null default true;

-- Not callable through the API (private schema); used by the policy below.
create function private.can_edit_household(hid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = hid and m.user_id = (select auth.uid()) and m.can_edit
  )
$$;
revoke all on function private.can_edit_household(uuid) from public;
grant execute on function private.can_edit_household(uuid) to authenticated;

-- Only members who can change the shared items may update them.
alter policy "households: members change shared data" on public.households
  using (private.can_edit_household(id) and (select auth.uid()) is not null)
  with check (private.can_edit_household(id));

-- Switch a member between "can change" and "look only".
create function public.set_member_can_edit(member uuid, allowed boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  hid uuid;
begin
  if me is null or member is null or allowed is null then raise exception 'not allowed'; end if;
  select household_id into hid from public.household_members where user_id = me and can_edit;
  if hid is null then raise exception 'not allowed'; end if;
  if not exists (select 1 from public.household_members where household_id = hid and user_id = member) then
    raise exception 'not allowed';
  end if;
  if not allowed and not exists (
    select 1 from public.household_members
    where household_id = hid and can_edit and user_id <> member
  ) then
    raise exception 'someone must keep it up';
  end if;
  update public.household_members set can_edit = allowed where household_id = hid and user_id = member;
end;
$$;
revoke all on function public.set_member_can_edit(uuid, boolean) from public, anon;
grant execute on function public.set_member_can_edit(uuid, boolean) to authenticated;

-- Same as before, but only for members who can change the shared items.
create or replace function public.create_household_invite(raw_token text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  hid uuid;
  expires timestamptz;
begin
  if me is null or raw_token !~ '^[a-f0-9]{64}$' then raise exception 'not allowed'; end if;
  select household_id into hid from public.household_members where user_id = me and can_edit;
  if hid is null then raise exception 'not allowed'; end if;
  if (select count(*) from public.household_members where household_id = hid) >= 4 then
    raise exception 'household full';
  end if;
  delete from public.household_invites where household_id = hid and (used_at is not null or expires_at < now());
  if (select count(*) from public.household_invites where household_id = hid) >= 5 then
    raise exception 'too many open invites';
  end if;
  insert into public.household_invites (token_hash, household_id, created_by)
    values (encode(sha256(convert_to(raw_token, 'UTF8')), 'hex'), hid, me)
    returning expires_at into expires;
  return expires;
end;
$$;

-- Same as before, plus: if nobody left can change the shared items, the
-- person who joined first takes over.
create or replace function public.leave_household()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  hid uuid;
begin
  if me is null then return; end if;
  delete from public.household_members where user_id = me returning household_id into hid;
  if hid is null then return; end if;
  if not exists (select 1 from public.household_members where household_id = hid) then
    delete from public.households where id = hid;
  elsif not exists (select 1 from public.household_members where household_id = hid and can_edit) then
    update public.household_members set can_edit = true
    where household_id = hid
      and user_id = (select user_id from public.household_members where household_id = hid order by joined_at, user_id limit 1);
  end if;
end;
$$;
