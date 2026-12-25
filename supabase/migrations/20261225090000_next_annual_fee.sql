-- Announced annual fee changes (Dec 25, 2026). Some issuers publish a new
-- annual fee ahead of its start date; Anna shows the coming change and uses
-- the new fee from that day on. Additive and nullable: existing rows read as
-- no change announced. cards keeps its row-level security and public
-- read-only policy.

alter table public.cards
  add column next_annual_fee numeric,
  add column next_fee_from date;

comment on column public.cards.next_annual_fee is
  'The annual fee the issuer has announced, in dollars; null when no change is announced. Source in source_url or the card_data_changes row.';
comment on column public.cards.next_fee_from is
  'The day next_annual_fee starts, as the issuer states it.';
