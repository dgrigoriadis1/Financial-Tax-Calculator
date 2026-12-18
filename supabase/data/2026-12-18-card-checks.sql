-- Card check, Dec 18, 2026 (Dimitri: "Check all the cards"). Data steward read
-- each issuer's own card page with the Firecrawl connector on Dec 18, 2026.
--
-- Matched the database, checked_on moved to Dec 18: BMO CashBack Mastercard,
-- CIBC Dividend Visa Infinite (10% on the first $3,000 over 4 statements, up to
-- $300; the $50 pre-authorized payment bonus and the first-year fee rebate are
-- not counted), Desjardins Cash Back World Elite Mastercard (page modified
-- 2026-10-19), RBC Cash Back Mastercard (5% extra on the first $2,000 for
-- 6 months, apply by Feb 2, 2027), Tangerine Money-Back (10% for 2 months on
-- top of regular cash back, up to $100 on $1,000, apply by Mar 15, 2027),
-- Tangerine Money-Back World Mastercard ($120 on $1,500 in 3 months, apply by
-- Mar 15, 2027).
--
-- Changed (welcome bonuses were counted on top of the regular earn, but the
-- issuers' terms say the 10% replaces it):
-- * TD Cash Back Visa Infinite: "10% in Cash Back Dollars ... is in place of,
--   and not in addition to" the regular 3% on bonus purchases, up to $3,500
--   in the first 3 months. Extra over the regular earn: 7% x $3,500 = $245
--   (was $350). The first-year fee rebate isn't counted.
-- * Scotia Momentum Visa Infinite: 10% total in the first 3 months on up to
--   $2,000; the bonus is the 10% less the regular rate ("Cash Back Bonus Rate
--   will be 6%" on 4% purchases). Cautious extra: 6% x $2,000 = $120 (was
--   $200). Accounts opened Nov 2, 2026 to Apr 30, 2027. First-year fee
--   waiver not counted.
-- Not read: American Express cards (the site is closed to the team's tools).

update public.cards set welcome_cashback = 245, checked_on = '2026-12-18' where id = 'td-cash-back-vi';
update public.cards set welcome_cashback = 120, checked_on = '2026-12-18' where id = 'scotia-momentum-vi';
update public.cards set checked_on = '2026-12-18' where id in ('bmo-cashback-mc','cibc-dividend-vi','desjardins-cash-back-we','rbc-cash-back-mc','tangerine-money-back','tangerine-world-mc');

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('td-cash-back-vi', 'welcome_cashback', '350', '245', 'https://www.td.com/ca/en/personal-banking/products/credit-cards/cash-back/cash-back-visa-infinite-card'),
 ('scotia-momentum-vi', 'welcome_cashback', '200', '120', 'https://www.scotiabank.com/ca/en/personal/credit-cards/visa/momentum-infinite-card.html');
