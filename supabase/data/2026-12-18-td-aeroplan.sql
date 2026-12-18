-- TD Aeroplan cards, Dec 18, 2026, read on TD's own pages with Firecrawl.
-- Point value (Dimitri, Dec 18, 2026): "The official figure is 1 to 1.5 cents
-- a point based on opportunities and what exists". Aeroplan publishes no fixed
-- value. Anna uses the low end, 1 cent, so it never overstates; the range is
-- shown in value_basis. TD's own first-year example values 20,000 points at
-- $400 (2 cents), which Anna doesn't use.
--
-- TD Aeroplan Visa Infinite (page read Dec 18, 2026):
-- * $139 fee. Minimum income $60,000 personal or $100,000 household.
-- * 1.5 points per $1 on gas, EV charging, grocery and Air Canada purchases,
--   up to $80,000 a year combined; 1 point per $1 on everything else.
--   Air Canada purchases aren't modelled (Anna's "flights" isn't airline-only).
-- * Welcome: 10,000 points on first purchase plus 15,000 after $3,000 in
--   90 days; Anna counts 25,000 at $3,000 in 3 months. The 25,000 anniversary
--   bonus at $12,000 in 12 months isn't counted.
-- * Conversion fee: not on page; TD's usual 2.5% (Data to check).
--
-- TD Aeroplan Visa Platinum (page read Dec 18, 2026):
-- * $89 fee (it isn't a no-fee card, as the original optimizer had it).
-- * 1 point per $1 on gas, EV charging, grocery and Air Canada purchases, up
--   to $80,000 a year combined; 1 point per $1.50 (0.667 a dollar) elsewhere.
-- * Welcome: 10,000 points on first purchase plus 10,000 after $1,500 in
--   90 days; Anna counts 20,000 at $1,500 in 3 months.
-- * Conversion fee: not on page; 2.5% (Data to check).

insert into public.reward_programs (id, name, cents_per_point, value_basis, source_url, checked_on) values
 ('aeroplan', 'Aeroplan', 1.000, 'No fixed value published. Dimitri set the range Dec 18, 2026: 1 to 1.5 cents a point depending on how points are redeemed. Anna uses the low end, 1 cent.', 'https://www.td.com/ca/en/personal-banking/products/credit-cards/aeroplan/aeroplan-visa-infinite-card', '2026-12-18');

insert into public.cards (id, issuer, name, kind, program_id, annual_fee, income_personal, fx_fee_pct, welcome_points, welcome_cashback, welcome_min_spend, welcome_months, welcome_ends_on, apply_url, source_url, checked_on, choice_count, choice_rate, choice_categories) values
 ('td-aeroplan-vi', 'TD', 'Aeroplan Visa Infinite', 'points', 'aeroplan', 139, 60000, 2.5, 25000, null, 3000, 3, null, 'https://www.td.com/ca/en/personal-banking/products/credit-cards/aeroplan/aeroplan-visa-infinite-card', 'https://www.td.com/ca/en/personal-banking/products/credit-cards/aeroplan/aeroplan-visa-infinite-card', '2026-12-18', null, null, null),
 ('td-aeroplan-platinum', 'TD', 'Aeroplan Visa Platinum', 'points', 'aeroplan', 89, null, 2.5, 20000, null, 1500, 3, null, 'https://www.td.com/ca/en/personal-banking/products/credit-cards/aeroplan/aeroplan-visa-platinum-card', 'https://www.td.com/ca/en/personal-banking/products/credit-cards/aeroplan/aeroplan-visa-platinum-card', '2026-12-18', null, null, null);

insert into public.card_earn_rates (card_id, category, rate, monthly_cap) values
 ('td-aeroplan-vi', 'gas', 1.5, null),
 ('td-aeroplan-vi', 'grocery', 1.5, null),
 ('td-aeroplan-vi', 'other', 1, null),
 ('td-aeroplan-platinum', 'gas', 1, null),
 ('td-aeroplan-platinum', 'grocery', 1, null),
 ('td-aeroplan-platinum', 'other', 0.667, null);

insert into public.card_cap_groups (card_id, position, categories, annual_cap) values
 ('td-aeroplan-vi', 1, array['gas','grocery'], 80000),
 ('td-aeroplan-platinum', 1, array['gas','grocery'], 80000);

insert into public.card_perks (card_id, label_en, label_fr, est_value, condition) values
 ('td-aeroplan-vi', 'Mobile device insurance (up to $1,000)', 'Assurance appareils mobiles (jusqu''à 1 000 $)', 15, 'always'),
 ('td-aeroplan-vi', 'Flight delay insurance (up to $500)', 'Assurance retard de vol (jusqu''à 500 $)', 15, 'flights'),
 ('td-aeroplan-platinum', 'Mobile device insurance (up to $1,000)', 'Assurance appareils mobiles (jusqu''à 1 000 $)', 15, 'always'),
 ('td-aeroplan-platinum', 'Flight delay insurance (up to $500)', 'Assurance retard de vol (jusqu''à 500 $)', 10, 'flights');

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('td-aeroplan-vi', 'card added', null, 'first load, verified on issuer page; Aeroplan at 1 cent (Dimitri: 1 to 1.5)', 'https://www.td.com/ca/en/personal-banking/products/credit-cards/aeroplan/aeroplan-visa-infinite-card'),
 ('td-aeroplan-platinum', 'card added', null, 'first load, verified on issuer page; Aeroplan at 1 cent (Dimitri: 1 to 1.5)', 'https://www.td.com/ca/en/personal-banking/products/credit-cards/aeroplan/aeroplan-visa-platinum-card');
