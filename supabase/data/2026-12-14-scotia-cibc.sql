-- Two more verified cards, loaded Dec 14, 2026 by the data steward.
-- Every figure is from the issuer's own pages; checked_on is the date of the
-- page copy that was read.
-- Scotia Momentum Visa Infinite (card page, copy of Dec 13, 2026; fees page,
-- effective Feb 1, 2026):
-- * 4% on groceries and recurring payments (bills, subscriptions); 2% on gas,
--   EV charging, daily transit and food delivery; 1% on the rest. Each of the
--   4% and 2% groups has its own $25,000 yearly limit ("the annual spend limit
--   of $25,000 in either the 4% or 2% earn rate categories").
-- * Restaurants earn 1%; only food delivery earns 2%. Anna's "restaurants and
--   delivery" category is set to 1% to stay on the low side.
-- * Income on the page ($60,000 personal) is guidance, not a hard limit.
-- * Welcome: 10% on the first $2,000 in 3 months, up to $200, for accounts
--   opened Nov 2, 2026 to Apr 30, 2027. The first-year fee waiver isn't counted.
-- CIBC Dividend Visa Infinite (card page, copy of Dec 13, 2026; benefits guide
-- BG-25B-DVIN; fee summary 11995-2026/10, current Oct 14, 2026):
-- * 4% on groceries and gas, 2% on dining, transportation and recurring
--   payments, 1% on the rest. Accelerated rates apply to the first $20,000 a
--   year at grocery stores and gas stations, and the first $50,000 a year in
--   total; after that 1%.
-- * Welcome: 10% up to $300 on $3,000 over the first 4 statements (the $50
--   pre-authorized payment bonus and fee rebate aren't counted). No end date on
--   the page.
-- * Foreign currency conversion: 2.5% (Scotiabank fees page; CIBC fee summary).
-- * Perk values are Anna's conservative estimates.

insert into public.cards (id, issuer, name, kind, program_id, annual_fee, income_personal, fx_fee_pct, welcome_points, welcome_cashback, welcome_min_spend, welcome_months, welcome_ends_on, apply_url, source_url, checked_on, choice_count, choice_rate, choice_categories) values
 ('scotia-momentum-vi', 'Scotiabank', 'Scotia Momentum Visa Infinite Card', 'cashback', null, 120, 60000, 2.5, null, 200, 2000, 3, '2027-04-30', 'https://www.scotiabank.com/ca/en/personal/credit-cards/visa/momentum-infinite-card.html', 'https://www.scotiabank.com/ca/en/personal/credit-cards/visa/momentum-infinite-card.html', '2026-12-13', null, null, null),
 ('cibc-dividend-vi', 'CIBC', 'Dividend Visa Infinite Card', 'cashback', null, 120, 60000, 2.5, null, 300, 3000, 4, null, 'https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/dividend-visa-infinite-card.html', 'https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/dividend-visa-infinite-card.html', '2026-12-13', null, null, null);

insert into public.card_earn_rates (card_id, category, rate, monthly_cap) values
 ('scotia-momentum-vi', 'grocery', 4, null),
 ('scotia-momentum-vi', 'utilities', 4, null),
 ('scotia-momentum-vi', 'streaming', 4, null),
 ('scotia-momentum-vi', 'gas', 2, null),
 ('scotia-momentum-vi', 'transit', 2, null),
 ('scotia-momentum-vi', 'other', 1, null),
 ('cibc-dividend-vi', 'grocery', 4, null),
 ('cibc-dividend-vi', 'gas', 4, null),
 ('cibc-dividend-vi', 'dining', 2, null),
 ('cibc-dividend-vi', 'transit', 2, null),
 ('cibc-dividend-vi', 'utilities', 2, null),
 ('cibc-dividend-vi', 'streaming', 2, null),
 ('cibc-dividend-vi', 'other', 1, null);

insert into public.card_cap_groups (card_id, position, categories, annual_cap) values
 ('scotia-momentum-vi', 1, array['grocery','utilities','streaming'], 25000),
 ('scotia-momentum-vi', 2, array['gas','transit'], 25000),
 ('cibc-dividend-vi', 1, array['grocery','gas'], 20000),
 ('cibc-dividend-vi', 2, array['grocery','gas','dining','transit','utilities','streaming'], 50000);

insert into public.card_perks (card_id, label_en, label_fr, est_value, condition) values
 ('scotia-momentum-vi', 'Mobile device insurance (up to $1,000)', 'Assurance appareils mobiles (jusqu''à 1 000 $)', 20, 'always'),
 ('scotia-momentum-vi', 'Travel medical, trip cancellation, flight delay and baggage insurance', 'Assurance soins médicaux en voyage, annulation de voyage, retard de vol et bagages', 40, 'travel'),
 ('cibc-dividend-vi', 'Mobile device insurance', 'Assurance appareils mobiles', 20, 'always'),
 ('cibc-dividend-vi', 'Purchase security and extended protection', 'Assurance protection des achats et garantie prolongée', 15, 'always'),
 ('cibc-dividend-vi', 'Out-of-province travel medical insurance', 'Assurance soins médicaux d''urgence hors province', 30, 'travel'),
 ('cibc-dividend-vi', 'Rental car collision and loss damage insurance', 'Assurance collision et dommages pour véhicules de location', 25, 'travel');

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('scotia-momentum-vi', 'card added', null, 'first load, verified on issuer page', 'https://www.scotiabank.com/ca/en/personal/credit-cards/visa/momentum-infinite-card.html'),
 ('cibc-dividend-vi', 'card added', null, 'first load, verified on issuer page and benefits guide', 'https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/dividend-visa-infinite-card.html');
