-- Household net worth (Dimitri's pick, Dec 19, 2026). Each member can choose to
-- share their own net worth totals with their household; nothing else of their
-- profile is shared. A member can change only their own row (existing policy
-- "household members: change own nickname" limits updates to auth.uid() = user_id),
-- and members already see each other's rows. Null means not shared.
alter table public.household_members
  add column shared_worth jsonb
    check (
      shared_worth is null
      or (jsonb_typeof(shared_worth) = 'object' and pg_column_size(shared_worth) < 512)
    );

grant update (shared_worth) on public.household_members to authenticated;
