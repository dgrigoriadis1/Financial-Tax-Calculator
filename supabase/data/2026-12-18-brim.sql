-- Brim World Elite Mastercard, read on brimfinancial.com/credit-cards with
-- Firecrawl on Dec 18, 2026.
-- * $89 fee. 1 point per $1 on everything. "1 point = $0.01" when redeemed on
--   a purchase or as cash back on the statement (Brim's FAQ on the same page).
-- * Foreign transaction fee: the page says both "1.5% foreign transaction
--   fee" and "0% foreign transaction fees"; Anna uses 1.5%, the cautious
--   reading, until Brim's disclosure settles it (Data to check).
-- * Minimum income and welcome offer: not on the page, so none counted.

insert into public.reward_programs (id, name, cents_per_point, value_basis, source_url, checked_on) values
 ('brim-rewards', 'Brim Rewards', 1.000, 'Issuer page (Brim credit cards, read Dec 18, 2026): 1 point = $0.01 on a purchase or as statement cash back.', 'https://brimfinancial.com/credit-cards', '2026-12-18');

insert into public.cards (id, issuer, name, kind, program_id, annual_fee, income_personal, fx_fee_pct, welcome_points, welcome_cashback, welcome_min_spend, welcome_months, welcome_ends_on, apply_url, source_url, checked_on, choice_count, choice_rate, choice_categories) values
 ('brim-world-elite', 'Brim Financial', 'World Elite Mastercard', 'points', 'brim-rewards', 89, null, 1.5, null, null, null, null, null, 'https://brimfinancial.com/credit-cards', 'https://brimfinancial.com/credit-cards', '2026-12-18', null, null, null);

insert into public.card_earn_rates (card_id, category, rate, monthly_cap) values
 ('brim-world-elite', 'other', 1, null);

insert into public.card_perks (card_id, label_en, label_fr, est_value, condition) values
 ('brim-world-elite', 'Trip cancellation and interruption insurance', 'Assurance annulation et interruption de voyage', 30, 'travel');

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('brim-world-elite', 'card added', null, 'first load, verified on issuer page', 'https://brimfinancial.com/credit-cards');
