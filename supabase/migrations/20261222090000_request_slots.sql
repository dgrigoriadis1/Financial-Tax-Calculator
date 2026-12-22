-- Per-visitor limits on the app's sign-in link, feedback form and check counts
-- (security launch list items 10 and 14, backlog item 26). Additive: one new table
-- and one new function; nothing existing changes.
--
-- Why in the database: Anna runs on serverless functions, so a limit kept in one
-- function's memory forgets everything on the next cold start or on another
-- instance. The database is the one place every instance shares.
--
-- Why per visitor: the app asks Supabase for sign-in links from Vercel's servers, so
-- Supabase's own per-address limit sees Vercel's address, not the visitor's. Without
-- this, one script hammering the app's sign-in form could use up the shared budget
-- and lock everyone out. The existing triggers (20261221120000) still cap the totals.
--
-- What is kept: the app sends a SHA-256 hash of the visitor's internet address
-- mixed with the day's date, never the address itself. Rows are deleted after one
-- hour by the function itself. No user id, no email.
--
-- anna:function-only request_slots
create table public.request_slots (
  id bigint generated always as identity primary key,
  bucket text not null check (bucket in ('sign_in', 'feedback', 'count')),
  key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);

-- Row-level security on and no policies and no grants: nobody reads or writes the
-- table through the API. Only take_request_slot (security definer) touches it.
alter table public.request_slots enable row level security;
revoke all on public.request_slots from public, anon, authenticated;

create index request_slots_bucket_key_idx on public.request_slots (bucket, key_hash, created_at);
create index request_slots_created_at_idx on public.request_slots (created_at);

-- Takes one slot for this visitor in this bucket and says whether it was allowed.
-- Limits (any 10 minutes): sign_in 5 per visitor and 300 overall; feedback 3 per
-- visitor and 60 overall; count 120 per visitor and 5,000 overall. The limits live
-- here, not in the caller, so nobody can ask for a bigger one.
create function public.take_request_slot(p_bucket text, p_key text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  per_visitor int;
  overall int;
  since timestamptz := now() - interval '10 minutes';
begin
  if p_bucket = 'sign_in' then per_visitor := 5; overall := 300;
  elsif p_bucket = 'feedback' then per_visitor := 3; overall := 60;
  elsif p_bucket = 'count' then per_visitor := 120; overall := 5000;
  else return false;
  end if;
  if p_key is null or p_key !~ '^[0-9a-f]{64}$' then return false; end if;

  -- One caller at a time per bucket, so parallel requests can't slip past the count.
  perform pg_advisory_xact_lock(hashtext('anna_request_slot_' || p_bucket));

  -- Keep the table small: nothing older than an hour is needed.
  delete from public.request_slots where bucket = p_bucket and created_at < now() - interval '1 hour';

  if (select count(*) from public.request_slots where bucket = p_bucket and created_at > since) >= overall then
    return false;
  end if;
  if (select count(*) from public.request_slots
      where bucket = p_bucket and key_hash = p_key and created_at > since) >= per_visitor then
    return false;
  end if;

  insert into public.request_slots (bucket, key_hash) values (p_bucket, p_key);
  return true;
end;
$$;

revoke all on function public.take_request_slot(text, text) from public;
grant execute on function public.take_request_slot(text, text) to anon, authenticated;
