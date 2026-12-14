-- First verified cards, loaded Dec 14, 2026 by the data steward.
-- Every figure is from the issuer's own page (source_url); checked_on is the
-- date of the page copy that was read.
-- Notes:
-- * Amex Cobalt: the page defines 5X as "eligible restaurants or food delivery
--   in Canada"; whether grocery stores qualify, and any cap, isn't stated on the
--   page, so groceries earn the 1X base rate here until confirmed (see STATUS).
--   Welcome offer: 1,250 points for each month with $750 of spend in the first
--   year, modelled as 15,000 points for $9,000 over 12 months.
-- * Tangerine: 2% in up to 3 chosen categories when cash back goes to a
--   Tangerine Savings Account (2 categories otherwise); modelled as 3.
-- * Perk values are Anna's conservative estimates.

insert into public.reward_programs (id, name, cents_per_point, value_basis, source_url, checked_on) values
 ('amex-mr-ca', 'American Express Membership Rewards', 1.000, 'Issuer page: 1,000 points = $10 toward purchases (statement credit). Travel transfers can be worth more; Anna uses the guaranteed value.', 'https://www.americanexpress.com/en-ca/credit-cards/cobalt-card/', '2026-10-27');

insert into public.cards (id, issuer, name, kind, program_id, annual_fee, income_personal, fx_fee_pct, welcome_points, welcome_cashback, welcome_min_spend, welcome_months, welcome_ends_on, apply_url, source_url, checked_on, choice_count, choice_rate, choice_categories) values
 ('amex-cobalt', 'American Express', 'Cobalt Card', 'points', 'amex-mr-ca', 191.88, null, 2.5, 15000, null, 9000, 12, null, 'https://www.americanexpress.com/en-ca/credit-cards/cobalt-card/', 'https://www.americanexpress.com/en-ca/credit-cards/cobalt-card/', '2026-10-27', null, null, null),
 ('tangerine-money-back', 'Tangerine', 'Money-Back Credit Card', 'cashback', null, 0, 12000, 2.5, null, 100, 1000, 2, '2027-03-15', 'https://www.tangerine.ca/en/personal/spend/credit-cards/money-back-credit-card', 'https://www.tangerine.ca/en/personal/spend/credit-cards/money-back-credit-card', '2026-12-13', 3, 2, array['grocery','dining','gas','entertainment','hotels','pharmacy','utilities','transit','foreign']);

insert into public.card_earn_rates (card_id, category, rate, monthly_cap) values
 ('amex-cobalt', 'dining', 5, null),
 ('amex-cobalt', 'streaming', 3, null),
 ('amex-cobalt', 'gas', 2, null),
 ('amex-cobalt', 'transit', 2, null),
 ('amex-cobalt', 'other', 1, null),
 ('tangerine-money-back', 'other', 0.5, null);

insert into public.card_perks (card_id, label_en, label_fr, est_value, condition) values
 ('amex-cobalt', 'Mobile device insurance', 'Assurance appareils mobiles', 20, 'always'),
 ('amex-cobalt', 'Purchase protection and extended warranty', 'Protection des achats et garantie prolongée', 15, 'always'),
 ('amex-cobalt', 'Travel medical, flight delay and baggage insurance', 'Assurance soins médicaux en voyage, retard de vol et bagages', 40, 'travel'),
 ('amex-cobalt', 'Front of The Line presale tickets', 'Billets en prévente Front of The Line', 10, 'entertainment'),
 ('tangerine-money-back', 'Purchase assurance and extended warranty', 'Assurance achats et garantie prolongée', 15, 'always'),
 ('tangerine-money-back', 'Mobile device insurance (up to $1,000)', 'Assurance appareils mobiles (jusqu''à 1 000 $)', 20, 'always'),
 ('tangerine-money-back', 'Rental car collision and loss damage insurance', 'Assurance collision et dommages pour véhicules de location', 25, 'travel');

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('amex-cobalt', 'card added', null, 'first load, verified on issuer page', 'https://www.americanexpress.com/en-ca/credit-cards/cobalt-card/'),
 ('tangerine-money-back', 'card added', null, 'first load, verified on issuer page', 'https://www.tangerine.ca/en/personal/spend/credit-cards/money-back-credit-card');
