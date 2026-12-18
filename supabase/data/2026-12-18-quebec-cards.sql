-- Three Québec cards, prepared Dec 18, 2026 by the data steward, each read on
-- the issuer's own page with the Firecrawl connector on Dec 18, 2026.
--
-- National Bank ECHO Cashback Mastercard (nbc.ca/.../echo.html):
-- * $30 annual fee, no minimum annual income.
-- * 1.5% on gas, groceries and online purchases, 1% on everything else.
--   No cap is shown on the page (its footnote 1 isn't readable): none counted.
-- * Conversion fee 2.5%: National Bank's help centre, for all its credit cards.
--
-- National Bank Platinum Mastercard (nbc.ca/.../platinum.html):
-- * $70 annual fee, no minimum annual income. À la carte points at
--   0.83 cents (nbc-a-la-carte, same program as the World Elite card).
-- * 2 points per $1 on groceries and restaurants only for the first $1,000 of
--   gross purchases each month (all categories together), then 1.5. Anna counts
--   1.5, the cautious reading, as it does for the World Elite card.
-- * 1.5 points per $1 on gas and EV charging, and on recurring bill payments
--   (modelled as "utilities" only; streaming isn't counted). 1.5 on À la carte
--   Travel bookings isn't a spending category in Anna, so not counted.
-- * 1 point per $1.50 on everything else = 0.667 points per $1.
-- * Conversion fee 2.5%: National Bank's help centre.
--
-- Desjardins Bonus Visa (desjardins.com/en/credit-cards/bonus-visa.html, and
-- the BONUSDOLLARS program page's rate table):
-- * No annual fee. BONUSDOLLARS are counted at $1 each, as cash back, as for
--   the Odyssey World Elite card.
-- * 2% at restaurants and on pre-authorized payments, on the first $3,600 a
--   year (Jan 1 to Dec 31), then 0.5%. Same wording as the Cash Back Visa: one
--   shared $3,600 cap, the cautious reading. Pre-authorized payments modelled
--   as "utilities" only.
-- * 2% entertainment and 2% alternative transportation (transit), 0.5% on
--   groceries, travel and everything else.
-- * No minimum income shown (income_personal null).
-- * Conversion fee 2.5%: Desjardins cardholder contract effective Oct 19, 2026.
--
-- Perk values are Anna's conservative estimates.

insert into public.cards (id, issuer, name, kind, program_id, annual_fee, income_personal, fx_fee_pct, welcome_points, welcome_cashback, welcome_min_spend, welcome_months, welcome_ends_on, apply_url, source_url, checked_on, choice_count, choice_rate, choice_categories) values
 ('nbc-echo-cashback', 'National Bank', 'ECHO Cashback Mastercard', 'cashback', null, 30, null, 2.5, null, null, null, null, null, 'https://www.nbc.ca/personal/mastercard-credit-cards/echo.html', 'https://www.nbc.ca/personal/mastercard-credit-cards/echo.html', '2026-12-18', null, null, null),
 ('nbc-platinum', 'National Bank', 'Platinum Mastercard', 'points', 'nbc-a-la-carte', 70, null, 2.5, null, null, null, null, null, 'https://www.nbc.ca/personal/mastercard-credit-cards/platinum.html', 'https://www.nbc.ca/personal/mastercard-credit-cards/platinum.html', '2026-12-18', null, null, null),
 ('desjardins-bonus-visa', 'Desjardins', 'Bonus Visa', 'cashback', null, 0, null, 2.5, null, null, null, null, null, 'https://www.desjardins.com/en/credit-cards/bonus-visa.html', 'https://www.desjardins.com/en/credit-cards/bonus-visa.html', '2026-12-18', null, null, null);

insert into public.card_earn_rates (card_id, category, rate, monthly_cap) values
 ('nbc-echo-cashback', 'grocery', 1.5, null),
 ('nbc-echo-cashback', 'gas', 1.5, null),
 ('nbc-echo-cashback', 'online', 1.5, null),
 ('nbc-echo-cashback', 'other', 1, null),
 ('nbc-platinum', 'grocery', 1.5, null),
 ('nbc-platinum', 'dining', 1.5, null),
 ('nbc-platinum', 'gas', 1.5, null),
 ('nbc-platinum', 'utilities', 1.5, null),
 ('nbc-platinum', 'other', 0.667, null),
 ('desjardins-bonus-visa', 'dining', 2, null),
 ('desjardins-bonus-visa', 'utilities', 2, null),
 ('desjardins-bonus-visa', 'entertainment', 2, null),
 ('desjardins-bonus-visa', 'transit', 2, null),
 ('desjardins-bonus-visa', 'other', 0.5, null);

insert into public.card_cap_groups (card_id, position, categories, annual_cap) values
 ('desjardins-bonus-visa', 1, array['dining','utilities'], 3600);

insert into public.card_perks (card_id, label_en, label_fr, est_value, condition) values
 ('nbc-echo-cashback', 'Purchase insurance (90 days) and extended warranty', 'Assurance achats (90 jours) et garantie prolongée', 10, 'always'),
 ('nbc-platinum', 'Travel insurance for trips up to 10 days', 'Assurance voyage pour les séjours de 10 jours ou moins', 25, 'travel'),
 ('nbc-platinum', 'Mobile device insurance (up to $1,000)', 'Assurance appareils mobiles (jusqu''à 1 000 $)', 15, 'always'),
 ('desjardins-bonus-visa', 'Purchase protection (90 days) and extended warranty', 'Protection des achats (90 jours) et garantie prolongée', 10, 'always'),
 ('desjardins-bonus-visa', 'Travel insurance for trips up to 3 days', 'Assurance voyage pour les séjours de 3 jours ou moins', 15, 'travel');

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('nbc-echo-cashback', 'card added', null, 'first load, verified on issuer page', 'https://www.nbc.ca/personal/mastercard-credit-cards/echo.html'),
 ('nbc-platinum', 'card added', null, 'first load, verified on issuer page', 'https://www.nbc.ca/personal/mastercard-credit-cards/platinum.html'),
 ('desjardins-bonus-visa', 'card added', null, 'first load, verified on issuer page', 'https://www.desjardins.com/en/credit-cards/bonus-visa.html');
