-- Credit card reference data for the optimizer: public product information
-- that anyone may read and nobody may change through the app. The data
-- steward updates it from issuers' official pages only, recording the source
-- link and the date checked on every row, and logs each change it finds.
-- anna:public-reference reward_programs, cards, card_earn_rates, card_perks, card_data_changes

create table public.reward_programs (
  id text primary key check (id ~ '^[a-z0-9-]{2,60}$'),
  name text not null,
  cents_per_point numeric(6, 3) not null check (cents_per_point >= 0),
  value_basis text not null,
  source_url text not null check (source_url ~ '^https://'),
  checked_on date not null
);

create table public.cards (
  id text primary key check (id ~ '^[a-z0-9-]{2,60}$'),
  issuer text not null,
  name text not null,
  kind text not null check (kind in ('points', 'cashback')),
  program_id text references public.reward_programs (id),
  annual_fee numeric(8, 2) not null check (annual_fee >= 0),
  income_personal numeric(10, 2) check (income_personal >= 0),
  fx_fee_pct numeric(5, 2) not null default 2.5 check (fx_fee_pct between 0 and 10),
  welcome_points integer check (welcome_points >= 0),
  welcome_cashback numeric(8, 2) check (welcome_cashback >= 0),
  welcome_min_spend numeric(10, 2) check (welcome_min_spend >= 0),
  welcome_months smallint check (welcome_months between 1 and 24),
  welcome_ends_on date,
  apply_url text check (apply_url ~ '^https://'),
  source_url text not null check (source_url ~ '^https://'),
  checked_on date not null,
  active boolean not null default true
);

create table public.card_earn_rates (
  card_id text not null references public.cards (id) on delete cascade,
  category text not null check (category in ('grocery','dining','gas','transit','pharmacy','streaming','online','utilities','flights','hotels','foreign','entertainment','other')),
  rate numeric(6, 3) not null check (rate >= 0),
  monthly_cap numeric(10, 2) check (monthly_cap >= 0),
  primary key (card_id, category)
);

create table public.card_perks (
  id uuid primary key default gen_random_uuid(),
  card_id text not null references public.cards (id) on delete cascade,
  label_en text not null,
  label_fr text not null,
  est_value numeric(8, 2) not null default 0 check (est_value >= 0),
  condition text not null check (condition in ('always','travel','flights','hotels','dining','entertainment'))
);

-- What changed, when, and where it was seen: the steward's audit trail.
create table public.card_data_changes (
  id uuid primary key default gen_random_uuid(),
  card_id text references public.cards (id) on delete set null,
  field text not null,
  old_value text,
  new_value text,
  source_url text not null check (source_url ~ '^https://'),
  detected_on date not null default current_date
);

create index card_perks_card_idx on public.card_perks (card_id);

alter table public.reward_programs enable row level security;
alter table public.cards enable row level security;
alter table public.card_earn_rates enable row level security;
alter table public.card_perks enable row level security;
alter table public.card_data_changes enable row level security;

create policy "reward_programs: public read" on public.reward_programs for select to anon, authenticated using (true);
create policy "cards: public read" on public.cards for select to anon, authenticated using (true);
create policy "card_earn_rates: public read" on public.card_earn_rates for select to anon, authenticated using (true);
create policy "card_perks: public read" on public.card_perks for select to anon, authenticated using (true);
-- card_data_changes: no policy, so the app can't read or write it.

revoke all on public.reward_programs, public.cards, public.card_earn_rates, public.card_perks, public.card_data_changes from anon, authenticated;
grant select on public.reward_programs, public.cards, public.card_earn_rates, public.card_perks to anon, authenticated;
