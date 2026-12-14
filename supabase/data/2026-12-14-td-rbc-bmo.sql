-- Three more verified cards, loaded Dec 14, 2026 by the data steward.
-- Every figure is from the issuer's own pages; checked_on is the date read.
-- TD Cash Back Visa Infinite (card page, "current as of April 30, 2025";
-- application form for the 2.5% conversion fee):
-- * 3% on groceries, gas and EV charging, public transit, and recurring bills
--   plus streaming and digital media; 1% on the rest. Each 3% group has its own
--   $15,000 yearly limit (recurring bills and streaming share one); above it 1%.
-- * Welcome: 10% on the first $3,500 in 3 months ($350). The first-year fee
--   rebate and auto club membership aren't counted. No end date on the page.
-- RBC Cash Back Mastercard (card page; co-application form 134397 (10/2026),
-- current Oct 1, 2026, for the 2.5% conversion fee):
-- * 2% groceries, 1% gas, EV charging, rideshare and transit, 0.5% the rest; no caps.
-- * Welcome: 5% extra on the first $2,000 in 6 months ($100), apply by Feb 2, 2027.
-- BMO CashBack Mastercard (card page; BMO's fees page for the conversion fee):
-- * 3% groceries up to $500 a statement, 1% recurring bills up to $500 a
--   statement, 0.5% the rest (and above those limits).
-- * The page shows no welcome amount, so none is counted. No minimum income is
--   stated. BMO's fees page says the conversion fee is "typically 2.5 percent"
--   (see Data to check).
-- * Perk values are Anna's conservative estimates.

insert into public.cards (id, issuer, name, kind, program_id, annual_fee, income_personal, fx_fee_pct, welcome_points, welcome_cashback, welcome_min_spend, welcome_months, welcome_ends_on, apply_url, source_url, checked_on, choice_count, choice_rate, choice_categories) values
 ('td-cash-back-vi', 'TD', 'Cash Back Visa Infinite Card', 'cashback', null, 139, 60000, 2.5, null, 350, 3500, 3, null, 'https://www.td.com/ca/en/personal-banking/products/credit-cards/cash-back/cash-back-visa-infinite-card', 'https://www.td.com/ca/en/personal-banking/products/credit-cards/cash-back/cash-back-visa-infinite-card', '2026-12-14', null, null, null),
 ('rbc-cash-back-mc', 'RBC', 'Cash Back Mastercard', 'cashback', null, 0, null, 2.5, null, 100, 2000, 6, '2027-02-02', 'https://www.rbcroyalbank.com/credit-cards/cash-back/rbc-cashback-mastercard.html', 'https://www.rbcroyalbank.com/credit-cards/cash-back/rbc-cashback-mastercard.html', '2026-12-13', null, null, null),
 ('bmo-cashback-mc', 'BMO', 'CashBack Mastercard', 'cashback', null, 0, null, 2.5, null, null, null, null, null, 'https://www.bmo.com/main/personal/credit-cards/bmo-cashback-mastercard/', 'https://www.bmo.com/main/personal/credit-cards/bmo-cashback-mastercard/', '2026-12-14', null, null, null);

insert into public.card_earn_rates (card_id, category, rate, monthly_cap) values
 ('td-cash-back-vi', 'grocery', 3, null),
 ('td-cash-back-vi', 'gas', 3, null),
 ('td-cash-back-vi', 'transit', 3, null),
 ('td-cash-back-vi', 'utilities', 3, null),
 ('td-cash-back-vi', 'streaming', 3, null),
 ('td-cash-back-vi', 'other', 1, null),
 ('rbc-cash-back-mc', 'grocery', 2, null),
 ('rbc-cash-back-mc', 'gas', 1, null),
 ('rbc-cash-back-mc', 'transit', 1, null),
 ('rbc-cash-back-mc', 'other', 0.5, null),
 ('bmo-cashback-mc', 'grocery', 3, 500),
 ('bmo-cashback-mc', 'utilities', 1, 500),
 ('bmo-cashback-mc', 'other', 0.5, null);

insert into public.card_cap_groups (card_id, position, categories, annual_cap) values
 ('td-cash-back-vi', 1, array['grocery'], 15000),
 ('td-cash-back-vi', 2, array['gas'], 15000),
 ('td-cash-back-vi', 3, array['transit'], 15000),
 ('td-cash-back-vi', 4, array['utilities','streaming'], 15000);

insert into public.card_perks (card_id, label_en, label_fr, est_value, condition) values
 ('td-cash-back-vi', 'Mobile device insurance (up to $1,000)', 'Assurance appareils mobiles (jusqu''à 1 000 $)', 20, 'always'),
 ('td-cash-back-vi', 'Travel medical and baggage insurance', 'Assurance soins médicaux en voyage et bagages', 40, 'travel'),
 ('rbc-cash-back-mc', 'Purchase protection and extended warranty', 'Protection des achats et garantie prolongée', 15, 'always'),
 ('bmo-cashback-mc', 'Purchase security and extended warranty', 'Protection des achats et garantie prolongée', 15, 'always');

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('td-cash-back-vi', 'card added', null, 'first load, verified on issuer page', 'https://www.td.com/ca/en/personal-banking/products/credit-cards/cash-back/cash-back-visa-infinite-card'),
 ('rbc-cash-back-mc', 'card added', null, 'first load, verified on issuer page', 'https://www.rbcroyalbank.com/credit-cards/cash-back/rbc-cashback-mastercard.html'),
 ('bmo-cashback-mc', 'card added', null, 'first load, verified on issuer page', 'https://www.bmo.com/main/personal/credit-cards/bmo-cashback-mastercard/');
