-- One more card, prepared Dec 18, 2026 by the data steward (not loaded yet:
-- loading changes what the live optimizer shows, so it waits for Dimitri's yes).
-- Simplii Financial Cash Back Visa Card (card page read Dec 18, 2026; no
-- "last updated" date on the page):
-- * No annual fee. 4% at restaurants, bars and coffee shops on up to $5,000 a
--   year; 1.5% on gas, groceries, drugstores and pre-authorized payments on up
--   to $15,000 a year combined; 0.5% on everything else.
-- * Pre-authorized payments are modelled as Anna's "utilities" category only
--   (conservative: streaming isn't counted).
-- * Welcome: double cash back at restaurants, bars and coffee shops for the
--   first 3 months, up to $80, "conditions apply", no end date shown. Not
--   counted, because it depends on dining spend and has no stated end date.
-- * Minimum income: $15,000 household (not personal), so income_personal is null.
-- * Conversion fee 2.5%: Simplii Financial Summary of Rates and Fees,
--   L 12658 E INT-2025/09, current as of September 1, 2025.
-- * Perk values are Anna's conservative estimates.

insert into public.cards (id, issuer, name, kind, program_id, annual_fee, income_personal, fx_fee_pct, welcome_points, welcome_cashback, welcome_min_spend, welcome_months, welcome_ends_on, apply_url, source_url, checked_on, choice_count, choice_rate, choice_categories) values
 ('simplii-cash-back-visa', 'Simplii Financial', 'Cash Back Visa Card', 'cashback', null, 0, null, 2.5, null, null, null, null, null, 'https://www.simplii.com/en/credit-cards/cash-back-visa.html', 'https://www.simplii.com/en/credit-cards/cash-back-visa.html', '2026-12-18', null, null, null);

insert into public.card_earn_rates (card_id, category, rate, monthly_cap) values
 ('simplii-cash-back-visa', 'dining', 4, null),
 ('simplii-cash-back-visa', 'gas', 1.5, null),
 ('simplii-cash-back-visa', 'grocery', 1.5, null),
 ('simplii-cash-back-visa', 'pharmacy', 1.5, null),
 ('simplii-cash-back-visa', 'utilities', 1.5, null),
 ('simplii-cash-back-visa', 'other', 0.5, null);

insert into public.card_cap_groups (card_id, position, categories, annual_cap) values
 ('simplii-cash-back-visa', 1, array['dining'], 5000),
 ('simplii-cash-back-visa', 2, array['gas','grocery','pharmacy','utilities'], 15000);

insert into public.card_perks (card_id, label_en, label_fr, est_value, condition) values
 ('simplii-cash-back-visa', 'Purchase security and extended protection', 'Assurance protection des achats et garantie prolongée', 15, 'always');

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('simplii-cash-back-visa', 'card added', null, 'first load, verified on issuer page', 'https://www.simplii.com/en/credit-cards/cash-back-visa.html');
