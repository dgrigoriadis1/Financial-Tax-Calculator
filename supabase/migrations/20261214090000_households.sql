-- Shared budget (backlog 12): a partner or roommates share some costs and plans,
-- each with their own sign-in. Each person's own budget stays in their own
-- profile; only the shared costs, shared plans and how they're split live here.
-- Up to 4 people per household, one household per person.
--
-- Who can do what:
-- - Members can read and change their household's shared data, and see who
--   else is in it (nicknames only).
-- - Nobody can add themselves: joining needs an invite link made by a member.
--   Only a hash of the invite token is stored, each invite works once and
--   expires after 7 days.
-- - Creating a household, making an invite, joining and leaving go through the
--   functions below, which check all of this.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.households (
  id uuid primary key default gen_random_uuid(),
  data jsonb not null default '{}'::jsonb
    check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 16384),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  nickname text not null default '' check (char_length(nickname) <= 40),
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id),
  unique (user_id)
);

create table public.household_invites (
  token_hash text primary key check (token_hash ~ '^[a-f0-9]{64}$'),
  household_id uuid not null references public.households (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days',
  used_at timestamptz
);

create index household_invites_household_idx on public.household_invites (household_id);

-- Not callable through the API (private schema); used by the policies below.
create function private.is_household_member(hid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = hid and m.user_id = (select auth.uid())
  )
$$;
revoke all on function private.is_household_member(uuid) from public;
grant execute on function private.is_household_member(uuid) to authenticated;

alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.household_invites enable row level security;

create policy "households: members read" on public.households
  for select to authenticated using (private.is_household_member(id) and (select auth.uid()) is not null);
create policy "households: members change shared data" on public.households
  for update to authenticated
  using (private.is_household_member(id) and (select auth.uid()) is not null)
  with check (private.is_household_member(id));

create policy "household members: members see each other" on public.household_members
  for select to authenticated using (private.is_household_member(household_id) and (select auth.uid()) is not null);
create policy "household members: change own nickname" on public.household_members
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "household invites: see the ones you made" on public.household_invites
  for select to authenticated using ((select auth.uid()) = created_by);

revoke all on public.households, public.household_members, public.household_invites from anon, authenticated;
grant select on public.households to authenticated;
grant update (data) on public.households to authenticated;
grant select on public.household_members to authenticated;
grant update (nickname) on public.household_members to authenticated;
grant select (household_id, expires_at, used_at) on public.household_invites to authenticated;

create function private.touch_household()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger households_touch before update on public.households
  for each row execute function private.touch_household();

-- Start a household with yourself in it.
create function public.create_household(my_nickname text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  hid uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  if exists (select 1 from public.household_members where user_id = me) then
    raise exception 'already in a household';
  end if;
  insert into public.households default values returning id into hid;
  insert into public.household_members (household_id, user_id, nickname)
    values (hid, me, left(coalesce(trim(my_nickname), ''), 40));
  return hid;
end;
$$;

-- Store an invite. The app makes a random 64-hex token and shows the link once;
-- only its SHA-256 is kept.
create function public.create_household_invite(raw_token text)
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
  select household_id into hid from public.household_members where user_id = me;
  if hid is null then raise exception 'not in a household'; end if;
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

-- Join with an invite link. Fails the same way for a wrong, used or expired link.
create function public.join_household(raw_token text, my_nickname text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  inv public.household_invites;
begin
  if me is null or raw_token !~ '^[a-f0-9]{64}$' then raise exception 'invite not valid'; end if;
  select * into inv from public.household_invites
    where token_hash = encode(sha256(convert_to(raw_token, 'UTF8')), 'hex')
      and used_at is null and expires_at > now()
    for update;
  if inv.token_hash is null then raise exception 'invite not valid'; end if;
  if exists (select 1 from public.household_members where user_id = me) then
    raise exception 'already in a household';
  end if;
  if (select count(*) from public.household_members where household_id = inv.household_id) >= 4 then
    raise exception 'household full';
  end if;
  insert into public.household_members (household_id, user_id, nickname)
    values (inv.household_id, me, left(coalesce(trim(my_nickname), ''), 40));
  update public.household_invites set used_at = now() where token_hash = inv.token_hash;
  return inv.household_id;
end;
$$;

-- Leave. The last person to leave removes the household and its shared data.
create function public.leave_household()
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
  if hid is not null and not exists (select 1 from public.household_members where household_id = hid) then
    delete from public.households where id = hid;
  end if;
end;
$$;

revoke all on function public.create_household(text) from public, anon;
revoke all on function public.create_household_invite(text) from public, anon;
revoke all on function public.join_household(text, text) from public, anon;
revoke all on function public.leave_household() from public, anon;
grant execute on function public.create_household(text) to authenticated;
grant execute on function public.create_household_invite(text) to authenticated;
grant execute on function public.join_household(text, text) to authenticated;
grant execute on function public.leave_household() to authenticated;
