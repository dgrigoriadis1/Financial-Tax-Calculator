-- Two more verified cards, loaded Dec 14, 2026 by the data steward.
-- Every figure is from the issuer's own pages; checked_on is the date read.
-- American Express SimplyCash Preferred Card (card page and Amex's cash back
-- cards page, read Dec 14, 2026):
-- * Fee: $9.99 a month ($119.88 a year) outside Québec; $119 a year in Québec.
--   Anna uses $119.88 so it never understates the cost.
-- * 4% on eligible gas and grocery purchases in Canada, 2% on everything else.
--   The card page caps grocery at $1,200 cash back a year ($30,000 of
--   purchases); Amex's benefits page footnote applies the $30,000 cap to the 4%
--   category without saying whether gas shares it. Anna counts one shared
--   $30,000 cap for gas and grocery, the cautious reading (see Data to check).
-- * Welcome: 10% on the first $2,000 in 3 months ($200), no end date shown.
-- * Conversion fee: not shown on the card or benefits pages; 2.5% as for the
--   other Amex card on file, listed under Data to check.
-- Desjardins Cash Back World Elite Mastercard (card page, modified 2026-10-19;
-- disclosure form "in effect as of October 13, 2026"):
-- * Fee $100. Minimum income $80,000 personal or $150,000 household.
-- * 4% groceries on the first $10,000 a year, 3% restaurants on the first
--   $6,000 a year (both January 1 to December 31), 3% entertainment, 3%
--   alternative transportation (transit, taxis, buses, public EV charging),
--   1% the rest. No welcome bonus shown. Conversion fee 2.50%.
-- * Perk values are Anna's conservative estimates.

insert into public.cards (id, issuer, name, kind, program_id, annual_fee, income_personal, fx_fee_pct, welcome_points, welcome_cashback, welcome_min_spend, welcome_months, welcome_ends_on, apply_url, source_url, checked_on, choice_count, choice_rate, choice_categories) values
 ('amex-simplycash-preferred', 'American Express', 'SimplyCash Preferred Card', 'cashback', null, 119.88, null, 2.5, null, 200, 2000, 3, null, 'https://www.americanexpress.com/en-ca/credit-cards/simply-cash-preferred/', 'https://www.americanexpress.com/en-ca/credit-cards/simply-cash-preferred/', '2026-12-14', null, null, null),
 ('desjardins-cash-back-we', 'Desjardins', 'Cash Back World Elite Mastercard', 'cashback', null, 100, 80000, 2.5, null, null, null, null, null, 'https://www.desjardins.com/en/credit-cards/cash-back-world-elite-mastercard.html', 'https://www.desjardins.com/en/credit-cards/cash-back-world-elite-mastercard.html', '2026-12-14', null, null, null);

insert into public.card_earn_rates (card_id, category, rate, monthly_cap) values
 ('amex-simplycash-preferred', 'gas', 4, null),
 ('amex-simplycash-preferred', 'grocery', 4, null),
 ('amex-simplycash-preferred', 'other', 2, null),
 ('desjardins-cash-back-we', 'grocery', 4, null),
 ('desjardins-cash-back-we', 'dining', 3, null),
 ('desjardins-cash-back-we', 'entertainment', 3, null),
 ('desjardins-cash-back-we', 'transit', 3, null),
 ('desjardins-cash-back-we', 'other', 1, null);

insert into public.card_cap_groups (card_id, position, categories, annual_cap) values
 ('amex-simplycash-preferred', 1, array['gas','grocery'], 30000),
 ('desjardins-cash-back-we', 1, array['grocery'], 10000),
 ('desjardins-cash-back-we', 2, array['dining'], 6000);

insert into public.card_perks (card_id, label_en, label_fr, est_value, condition) values
 ('amex-simplycash-preferred', 'Mobile device insurance (up to $1,000)', 'Assurance appareils mobiles (jusqu''à 1 000 $)', 20, 'always'),
 ('amex-simplycash-preferred', 'Purchase protection and extended warranty', 'Protection des achats et garantie prolongée', 15, 'always'),
 ('amex-simplycash-preferred', 'Travel medical, flight delay and baggage insurance', 'Assurance soins médicaux en voyage, retard de vol et bagages', 40, 'travel'),
 ('desjardins-cash-back-we', 'Mobile device insurance (up to $1,500)', 'Assurance appareils mobiles (jusqu''à 1 500 $)', 20, 'always'),
 ('desjardins-cash-back-we', 'Purchase protection and extended warranty', 'Protection des achats et garantie prolongée', 15, 'always'),
 ('desjardins-cash-back-we', 'Travel medical, trip cancellation and baggage insurance', 'Assurance soins médicaux en voyage, annulation et bagages', 40, 'travel'),
 ('desjardins-cash-back-we', 'Rental car collision and loss damage insurance', 'Assurance collision et dommages pour véhicules de location', 25, 'travel');

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('amex-simplycash-preferred', 'card added', null, 'first load, verified on issuer page', 'https://www.americanexpress.com/en-ca/credit-cards/simply-cash-preferred/'),
 ('desjardins-cash-back-we', 'card added', null, 'first load, verified on issuer page', 'https://www.desjardins.com/en/credit-cards/cash-back-world-elite-mastercard.html');
