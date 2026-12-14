-- The shared profile now carries the living budget (regular costs, planned
-- expenses, changes; at most 40 of each, cleaned on the server). Raise the
-- size limit from 8 KB to 32 KB so a full budget fits. Still a hard cap, so
-- the column can't be used as general storage. RLS is unchanged.
alter table public.profiles drop constraint if exists profiles_details_check;
alter table public.profiles
  add constraint profiles_details_check
    check (jsonb_typeof(details) = 'object' and pg_column_size(details) < 32768);
