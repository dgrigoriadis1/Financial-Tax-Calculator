-- One more verified card, loaded Dec 17, 2026 by the data steward.
-- Tangerine Money-Back World Mastercard (card page read Dec 17, 2026; the page
-- shows no "last updated" date):
-- * No annual fee. 2% in 2 chosen categories, 3 when cash back goes to a
--   Tangerine Savings Account (modelled as 3, like the Money-Back card); 0.5%
--   the rest. No cash back cap stated.
-- * Welcome: $120 after $1,500 in net purchases within 90 days of activation;
--   apply by March 15, 2027.
-- * Minimum income: not stated on the page, so none is set.
-- * Conversion fee 2.50%.
-- * Perk values are Anna's conservative estimates. Shell, FlexiRoam and Fubo
--   offers aren't counted.

insert into public.cards (id, issuer, name, kind, program_id, annual_fee, income_personal, fx_fee_pct, welcome_points, welcome_cashback, welcome_min_spend, welcome_months, welcome_ends_on, apply_url, source_url, checked_on, choice_count, choice_rate, choice_categories) values
 ('tangerine-world-mc', 'Tangerine', 'Money-Back World Mastercard', 'cashback', null, 0, null, 2.5, null, 120, 1500, 3, '2027-03-15', 'https://www.tangerine.ca/en/products/spending/creditcard/world', 'https://www.tangerine.ca/en/products/spending/creditcard/world', '2026-12-17', 3, 2, array['grocery','dining','gas','entertainment','hotels','pharmacy','utilities','transit','foreign']);

insert into public.card_earn_rates (card_id, category, rate, monthly_cap) values
 ('tangerine-world-mc', 'other', 0.5, null);

insert into public.card_perks (card_id, label_en, label_fr, est_value, condition) values
 ('tangerine-world-mc', 'Purchase assurance and extended warranty', 'Assurance achats et garantie prolongée', 15, 'always'),
 ('tangerine-world-mc', 'Mobile device insurance (up to $1,000)', 'Assurance appareils mobiles (jusqu''à 1 000 $)', 20, 'always'),
 ('tangerine-world-mc', 'Rental car collision and loss damage insurance', 'Assurance collision et dommages pour véhicules de location', 25, 'travel');

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('tangerine-world-mc', 'card added', null, 'first load, verified on issuer page', 'https://www.tangerine.ca/en/products/spending/creditcard/world');
