-- New-client offers from banks and other institutions (idea 56, Dec 25, 2026):
-- chequing sign-up bonuses, savings rate boosts, card welcome boosts,
-- brokerage and transfer bonuses, and bundled offers. Public product facts
-- that anyone may read and nobody may change through the app. The data
-- steward loads them from each institution's own terms page only, with the
-- link and the day it was read (docs/DATA-REFRESH.md, monthly sweep). Anna
-- hides an offer after its end date. Additive: a new table, nothing changed.
-- anna:public-reference bank_offers

create table public.bank_offers (
  id text primary key check (id ~ '^[a-z0-9-]{2,60}$'),
  -- A BankId from web/lib/accounts/banks.ts.
  institution text not null check (institution ~ '^[a-z0-9-]{2,40}$'),
  kind text not null check (kind in ('chequing', 'savings', 'card', 'brokerage', 'transfer', 'bundle')),
  title_en text not null,
  title_fr text not null,
  -- What a new client gets, as the institution states it.
  gets_en text not null,
  gets_fr text not null,
  eligibility_en text not null,
  eligibility_fr text not null,
  -- The dollar cap, and what it caps: purchases, deposits or the bonus itself.
  cap numeric(12, 2) check (cap >= 0),
  cap_basis text check (cap_basis in ('purchases', 'deposits', 'bonus')),
  -- How long the offer runs for one client, in days.
  length_days smallint check (length_days between 1 and 730),
  -- The first and last day a new client can join, as the terms state; null when not stated.
  starts_on date,
  ends_on date,
  terms_url text not null check (terms_url ~ '^https://'),
  checked_on date not null,
  active boolean not null default true,
  check (ends_on is null or starts_on is null or ends_on >= starts_on),
  check ((cap is null) = (cap_basis is null))
);

comment on table public.bank_offers is
  'New-client offers from banks and institutions, from each institution''s own terms page (terms_url, checked_on). Hidden after ends_on.';

alter table public.bank_offers enable row level security;
create policy "bank_offers: public read" on public.bank_offers for select to anon, authenticated using (true);
revoke all on public.bank_offers from anon, authenticated;
grant select on public.bank_offers to anon, authenticated;
