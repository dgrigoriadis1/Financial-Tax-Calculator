-- First-year fee rebates (Dec 18, 2026). Many issuers rebate the annual fee in
-- the first year as part of a current offer; the optimizer counts it in the
-- first-year value only, and only while the card's offer is live.
-- Additive, not null with a false default: existing rows read as no rebate.
-- cards keeps its row-level security and public read-only policy.

alter table public.cards
  add column first_year_fee_waived boolean not null default false;

comment on column public.cards.first_year_fee_waived is
  'True when the issuer''s current offer rebates the annual fee for the first year. Source in source_url.';
