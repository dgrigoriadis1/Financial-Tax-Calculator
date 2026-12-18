-- Two more Desjardins cards, prepared Dec 18, 2026 by the data steward, each
-- read on its card page with the Firecrawl connector on Dec 18, 2026, with the
-- BONUSDOLLARS program page's rate table. BONUSDOLLARS count at $1 each, as
-- cash back, as for the Odyssey World Elite and Bonus Visa.
--
-- Odyssey Gold Visa (desjardins.com/en/credit-cards/odyssey-gold-visa.html):
-- * $110 annual fee; no minimum income shown (income_personal null).
-- * 2% at restaurants and on pre-authorized payments, on the first $6,000 a
--   year; the page names both together with "in this category", so one shared
--   $6,000 cap is counted (the cautious reading, as for the Bonus Visa).
--   Pre-authorized payments modelled as "utilities" only.
-- * 2% on travel (flights and hotels) on the first $15,000 a year.
-- * 2% entertainment and alternative transportation (transit).
-- * 0.65% on groceries and everything else.
-- * Comprehensive travel insurance up to 60 days.
--
-- Odyssey Visa Infinite Privilege
-- (desjardins.com/en/credit-cards/odyssey-visa-infinite-privilege.html):
-- * $395 annual fee for non-members ($295 for Desjardins members); Anna
--   counts $395 since it can't tell who is a member. Minimum income $150,000
--   personal or $200,000 household.
-- * 3% groceries; 4% restaurants, entertainment and alternative
--   transportation; 3% travel on the first $25,000 a year; 1.5% on
--   pre-authorized payments and everything else.
-- * Comprehensive travel insurance up to 60 days.
--
-- Conversion fee: 2.5% used for both; not stated on either page (Data to check).
-- Perk values are Anna's conservative estimates.

insert into public.cards (id, issuer, name, kind, program_id, annual_fee, income_personal, fx_fee_pct, welcome_points, welcome_cashback, welcome_min_spend, welcome_months, welcome_ends_on, apply_url, source_url, checked_on, choice_count, choice_rate, choice_categories) values
 ('desjardins-odyssey-gold', 'Desjardins', 'Odyssey Gold Visa', 'cashback', null, 110, null, 2.5, null, null, null, null, null, 'https://www.desjardins.com/en/credit-cards/odyssey-gold-visa.html', 'https://www.desjardins.com/en/credit-cards/odyssey-gold-visa.html', '2026-12-18', null, null, null),
 ('desjardins-odyssey-vip', 'Desjardins', 'Odyssey Visa Infinite Privilege', 'cashback', null, 395, 150000, 2.5, null, null, null, null, null, 'https://www.desjardins.com/en/credit-cards/odyssey-visa-infinite-privilege.html', 'https://www.desjardins.com/en/credit-cards/odyssey-visa-infinite-privilege.html', '2026-12-18', null, null, null);

insert into public.card_earn_rates (card_id, category, rate, monthly_cap) values
 ('desjardins-odyssey-gold', 'dining', 2, null),
 ('desjardins-odyssey-gold', 'utilities', 2, null),
 ('desjardins-odyssey-gold', 'flights', 2, null),
 ('desjardins-odyssey-gold', 'hotels', 2, null),
 ('desjardins-odyssey-gold', 'entertainment', 2, null),
 ('desjardins-odyssey-gold', 'transit', 2, null),
 ('desjardins-odyssey-gold', 'grocery', 0.65, null),
 ('desjardins-odyssey-gold', 'other', 0.65, null),
 ('desjardins-odyssey-vip', 'grocery', 3, null),
 ('desjardins-odyssey-vip', 'dining', 4, null),
 ('desjardins-odyssey-vip', 'entertainment', 4, null),
 ('desjardins-odyssey-vip', 'transit', 4, null),
 ('desjardins-odyssey-vip', 'flights', 3, null),
 ('desjardins-odyssey-vip', 'hotels', 3, null),
 ('desjardins-odyssey-vip', 'other', 1.5, null);

insert into public.card_cap_groups (card_id, position, categories, annual_cap) values
 ('desjardins-odyssey-gold', 1, array['dining','utilities'], 6000),
 ('desjardins-odyssey-gold', 2, array['flights','hotels'], 15000),
 ('desjardins-odyssey-vip', 1, array['flights','hotels'], 25000);

insert into public.card_perks (card_id, label_en, label_fr, est_value, condition) values
 ('desjardins-odyssey-gold', 'Comprehensive travel insurance, trips up to 60 days', 'Assurance voyage complète, séjours jusqu''à 60 jours', 60, 'travel'),
 ('desjardins-odyssey-vip', 'Comprehensive travel insurance, trips up to 60 days', 'Assurance voyage complète, séjours jusqu''à 60 jours', 60, 'travel');

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('desjardins-odyssey-gold', 'card added', null, 'first load, verified on issuer page', 'https://www.desjardins.com/en/credit-cards/odyssey-gold-visa.html'),
 ('desjardins-odyssey-vip', 'card added', null, 'first load, verified on issuer page', 'https://www.desjardins.com/en/credit-cards/odyssey-visa-infinite-privilege.html');
