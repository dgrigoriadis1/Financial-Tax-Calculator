-- The shared profile, saved to the account for signed-in users so it follows
-- them between devices. Same row-level security as before: a person can only
-- read and update their own row. Size-limited so it can't be used as storage.
alter table public.profiles
  add column details jsonb not null default '{}'::jsonb
    check (jsonb_typeof(details) = 'object' and pg_column_size(details) < 8192),
  add column details_updated_at timestamptz;
