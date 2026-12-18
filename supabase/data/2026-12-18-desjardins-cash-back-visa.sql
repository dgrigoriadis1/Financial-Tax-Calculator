-- One more card, prepared Dec 18, 2026 by the data steward, read with the
-- Firecrawl connector (first card checked that way).
-- Desjardins Cash Back Visa (card page, modified 2026-10-19, read Dec 18, 2026):
-- * No annual fee. 2% at restaurants and on pre-authorized payments, on the
--   first $3,600 of purchases a year (January 1 to December 31), then 0.5%.
--   The page's "Annual cap" box names both categories together and its note
--   says "in this category", so it's unclear whether each has its own $3,600.
--   Anna counts one shared $3,600 cap, the cautious reading (Data to check).
-- * 2% entertainment and 2% alternative transportation (transit, taxis, buses,
--   public EV charging), no cap shown. 0.5% on everything else.
-- * Pre-authorized payments are modelled as Anna's "utilities" category only
--   (conservative: streaming isn't counted).
-- * No welcome offer and no minimum income shown, so income_personal is null.
-- * Conversion fee 2.50%: Desjardins cardholder contract (outside Québec),
--   effective October 19, 2026, which lists the Cash Back Visa with no fee.
-- * Perk values are Anna's conservative estimates.

insert into public.cards (id, issuer, name, kind, program_id, annual_fee, income_personal, fx_fee_pct, welcome_points, welcome_cashback, welcome_min_spend, welcome_months, welcome_ends_on, apply_url, source_url, checked_on, choice_count, choice_rate, choice_categories) values
 ('desjardins-cash-back-visa', 'Desjardins', 'Cash Back Visa', 'cashback', null, 0, null, 2.5, null, null, null, null, null, 'https://www.desjardins.com/en/credit-cards/cash-back-visa.html', 'https://www.desjardins.com/en/credit-cards/cash-back-visa.html', '2026-12-18', null, null, null);

insert into public.card_earn_rates (card_id, category, rate, monthly_cap) values
 ('desjardins-cash-back-visa', 'dining', 2, null),
 ('desjardins-cash-back-visa', 'utilities', 2, null),
 ('desjardins-cash-back-visa', 'entertainment', 2, null),
 ('desjardins-cash-back-visa', 'transit', 2, null),
 ('desjardins-cash-back-visa', 'other', 0.5, null);

insert into public.card_cap_groups (card_id, position, categories, annual_cap) values
 ('desjardins-cash-back-visa', 1, array['dining','utilities'], 3600);

insert into public.card_perks (card_id, label_en, label_fr, est_value, condition) values
 ('desjardins-cash-back-visa', 'Mobile device insurance (up to $1,000)', 'Assurance appareils mobiles (jusqu''à 1 000 $)', 15, 'always'),
 ('desjardins-cash-back-visa', 'Purchase protection and extended warranty', 'Protection des achats et garantie prolongée', 10, 'always'),
 ('desjardins-cash-back-visa', 'Travel insurance for trips up to 3 days', 'Assurance voyage pour les séjours de 3 jours ou moins', 15, 'travel');

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('desjardins-cash-back-visa', 'card added', null, 'first load, verified on issuer page', 'https://www.desjardins.com/en/credit-cards/cash-back-visa.html');
