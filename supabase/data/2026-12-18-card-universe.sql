-- Card universe, batch 1, Dec 18, 2026 (Dimitri: "try to get updates on all
-- the cards in our universe"). Each card read on the issuer's own page with
-- the Firecrawl connector on Dec 18, 2026. Perk values are Anna's
-- conservative estimates. Conversion fees marked "not on page" are RBC's and
-- Rogers' usual 2.5%, listed under Data to check until a disclosure confirms.
--
-- Rogers Red World Elite Mastercard (rogersbank.com card details page):
-- * No annual fee. Minimum income $80,000 personal or $150,000 household.
-- * 1.5% on all eligible purchases without a Rogers service (2% with one),
--   3% on purchases in U.S. dollars, 5% on Rogers purchases. Anna counts 1.5%
--   everywhere, the reading that fits anyone; the U.S. dollar 3% isn't counted
--   because Anna's "foreign" category mixes all currencies.
-- * Conversion fee 2.5% (stated in the page's footnote).
--
-- RBC Cash Back Preferred World Elite Mastercard (rbcroyalbank.com):
-- * $120 fee. Minimum income $80,000 personal or $150,000 household.
-- * 3% on groceries, dining, food delivery, gas, EV charging, rideshare,
--   transit, streaming and gaming; 1% on the rest; no cap ("unlimited").
-- * Welcome: 15% extra cash back on the first $2,000 for 3 months ($300),
--   apply by March 1, 2027. Conversion fee: not on page (2.5%).
--
-- RBC Avion Visa Infinite (rbcroyalbank.com):
-- * $120 fee. Minimum income $60,000 personal or $100,000 household.
-- * 1.25 Avion points per $1 on travel purchases (flights and hotels here),
--   1 point on the rest. "100 points = $1 CAD" for travel (page notes 19, 40).
-- * Welcome: 35,000 points on approval plus 20,000 after $5,000 in 6 months;
--   Anna counts 55,000 only when the $5,000 is reached (cautious). Apply by
--   February 24, 2027. Conversion fee: not on page (2.5%).
--
-- RBC ION+ Visa (rbcroyalbank.com):
-- * $48 fee. 3 Avion points per $1 on groceries, gas and EV charging, dining,
--   food delivery, transit, rideshare and streaming; 1 point on the rest.
-- * Point value from the same page: 14,000 points = "$100 of value in gift
--   cards", about 0.714 cents a point (ION holders don't get Avion Elite's
--   1 cent travel rate). Welcome 14,000 points: its spending condition isn't
--   on the page, so it isn't counted. Conversion fee: not on page (2.5%).

insert into public.reward_programs (id, name, cents_per_point, value_basis, source_url, checked_on) values
 ('rbc-avion-elite', 'RBC Avion Rewards (Avion Elite)', 1.000, 'Issuer page (RBC Avion Visa Infinite, read Dec 18, 2026): 100 points = $1 CAD toward travel. Anna uses this fixed rate.', 'https://www.rbcroyalbank.com/credit-cards/travel/rbc-avion-visa-infinite.html', '2026-12-18'),
 ('rbc-avion-ion', 'RBC Avion Rewards (ION)', 0.714, 'Issuer page (RBC ION+ Visa, read Dec 18, 2026): 14,000 points = $100 in gift cards, about 0.714 cents a point.', 'https://www.rbcroyalbank.com/credit-cards/rewards/rbc-ion-plus-visa.html', '2026-12-18');

insert into public.cards (id, issuer, name, kind, program_id, annual_fee, income_personal, fx_fee_pct, welcome_points, welcome_cashback, welcome_min_spend, welcome_months, welcome_ends_on, apply_url, source_url, checked_on, choice_count, choice_rate, choice_categories) values
 ('rogers-red-we', 'Rogers Bank', 'Rogers Red World Elite Mastercard', 'cashback', null, 0, 80000, 2.5, null, null, null, null, null, 'https://www.rogersbank.com/en/rogers_red_worldelite_mastercard_details/', 'https://www.rogersbank.com/en/rogers_red_worldelite_mastercard_details/', '2026-12-18', null, null, null),
 ('rbc-cash-back-preferred-we', 'RBC', 'Cash Back Preferred World Elite Mastercard', 'cashback', null, 120, 80000, 2.5, null, 300, 2000, 3, '2027-03-01', 'https://www.rbcroyalbank.com/credit-cards/cash-back/rbc-preferred-world-elite-mastercard.html', 'https://www.rbcroyalbank.com/credit-cards/cash-back/rbc-preferred-world-elite-mastercard.html', '2026-12-18', null, null, null),
 ('rbc-avion-vi', 'RBC', 'Avion Visa Infinite', 'points', 'rbc-avion-elite', 120, 60000, 2.5, 55000, null, 5000, 6, '2027-02-24', 'https://www.rbcroyalbank.com/credit-cards/travel/rbc-avion-visa-infinite.html', 'https://www.rbcroyalbank.com/credit-cards/travel/rbc-avion-visa-infinite.html', '2026-12-18', null, null, null),
 ('rbc-ion-plus', 'RBC', 'ION+ Visa', 'points', 'rbc-avion-ion', 48, null, 2.5, null, null, null, null, null, 'https://www.rbcroyalbank.com/credit-cards/rewards/rbc-ion-plus-visa.html', 'https://www.rbcroyalbank.com/credit-cards/rewards/rbc-ion-plus-visa.html', '2026-12-18', null, null, null);

insert into public.card_earn_rates (card_id, category, rate, monthly_cap) values
 ('rogers-red-we', 'other', 1.5, null),
 ('rbc-cash-back-preferred-we', 'grocery', 3, null),
 ('rbc-cash-back-preferred-we', 'dining', 3, null),
 ('rbc-cash-back-preferred-we', 'gas', 3, null),
 ('rbc-cash-back-preferred-we', 'transit', 3, null),
 ('rbc-cash-back-preferred-we', 'streaming', 3, null),
 ('rbc-cash-back-preferred-we', 'other', 1, null),
 ('rbc-avion-vi', 'flights', 1.25, null),
 ('rbc-avion-vi', 'hotels', 1.25, null),
 ('rbc-avion-vi', 'other', 1, null),
 ('rbc-ion-plus', 'grocery', 3, null),
 ('rbc-ion-plus', 'gas', 3, null),
 ('rbc-ion-plus', 'dining', 3, null),
 ('rbc-ion-plus', 'transit', 3, null),
 ('rbc-ion-plus', 'streaming', 3, null),
 ('rbc-ion-plus', 'other', 1, null);

insert into public.card_perks (card_id, label_en, label_fr, est_value, condition) values
 ('rbc-avion-vi', 'Trip cancellation insurance', 'Assurance annulation de voyage', 30, 'travel'),
 ('rbc-avion-vi', 'Mobile device insurance', 'Assurance appareils mobiles', 15, 'always'),
 ('rbc-ion-plus', 'Mobile device insurance (up to $1,000)', 'Assurance appareils mobiles (jusqu''à 1 000 $)', 15, 'always');

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('rogers-red-we', 'card added', null, 'first load, verified on issuer page', 'https://www.rogersbank.com/en/rogers_red_worldelite_mastercard_details/'),
 ('rbc-cash-back-preferred-we', 'card added', null, 'first load, verified on issuer page', 'https://www.rbcroyalbank.com/credit-cards/cash-back/rbc-preferred-world-elite-mastercard.html'),
 ('rbc-avion-vi', 'card added', null, 'first load, verified on issuer page', 'https://www.rbcroyalbank.com/credit-cards/travel/rbc-avion-visa-infinite.html'),
 ('rbc-ion-plus', 'card added', null, 'first load, verified on issuer page', 'https://www.rbcroyalbank.com/credit-cards/rewards/rbc-ion-plus-visa.html');
