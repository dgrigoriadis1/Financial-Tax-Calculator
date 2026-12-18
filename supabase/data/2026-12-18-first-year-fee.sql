-- First-year fee rebates, from each issuer's own page read Dec 18, 2026 with
-- Firecrawl (the same pages as the card loads that day):
-- * TD Cash Back Visa Infinite, TD Aeroplan Visa Infinite, TD Aeroplan Visa
--   Platinum: "Annual Fee rebate for the first year".
-- * CIBC Dividend Visa Infinite ("$120 — first year rebated"), CIBC Aventura
--   Visa Infinite ("one-time annual fee rebate ($139)").
-- * Scotia Momentum Visa Infinite: "no annual fee in the first year" (accounts
--   opened Nov 2, 2026 to Apr 30, 2027).
-- * BMO eclipse Visa Infinite and BMO Blue Rewards World Elite: first year
--   waived (data steward's read of both pages).
update public.cards set first_year_fee_waived = true
 where id in ('td-cash-back-vi','td-aeroplan-vi','td-aeroplan-platinum','cibc-dividend-vi','cibc-aventura-vi','scotia-momentum-vi','bmo-eclipse-vi','bmo-blue-rewards-we');

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url)
select id, 'first_year_fee_waived', 'false', 'true', source_url from public.cards
 where id in ('td-cash-back-vi','td-aeroplan-vi','td-aeroplan-platinum','cibc-dividend-vi','cibc-aventura-vi','scotia-momentum-vi','bmo-eclipse-vi','bmo-blue-rewards-we');
