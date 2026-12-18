-- Points programs and their cards, Dec 18, 2026 (Dimitri: 1 to 1.5 cents a
-- point is the usual range; "find the research to prove it").
-- Research (read Dec 18, 2026 with Firecrawl):
-- * Each issuer's own stated redemption rate, used first.
-- * Milesopedia, "Points and miles values in Canada" (values updated Nov 3,
--   2026): https://milesopedia.com/en/points-miles-value-canada/ , a published
--   reference, used where an issuer states no fixed rate (CIBC Aventura).
-- What the research shows: travel and transfer programs sit at or above
-- 1 to 1.5 cents (Aeroplan 1.5 economy to 2 reference; RBC Avion 1 booked,
-- 1.7 reference; Amex Membership Rewards 1 to 1.7; CIBC Aventura 1, up to
-- 2.3 on its airline chart). Fixed-value bank programs sit at or below 1 cent
-- (Scene+ 1; MBNA 1; National Bank 0.83; BMO 0.67; TD Rewards 0.5;
-- PC Optimum 0.1). Anna uses the issuer's own rate when it has one, and the
-- low end otherwise, so it never overstates.
--
-- Cards (each read on the issuer's own page Dec 18, 2026; details in the
-- pull request). Cautious choices:
-- * Staged welcome offers count the stage that needs only spending, at its
--   full threshold (Scotia Passport 35,000 at $10,000 in 6 months; Gold Amex
--   65,000 at $7,500 in 12 months; Aventura 35,000 at $3,000 in 4 months;
--   MBNA 20,000 at $2,000 in 3 months, the paperless 10,000 left out;
--   National Bank 5,000 at $5,000 in 3 months, the bonuses that need
--   insurance or a chequing account left out). BMO's two pages don't show
--   their offers' conditions, so none is counted.
-- * National Bank's 5 points on groceries and dining stop after $2,500 of all
--   purchases each month; Anna counts the after-cap 2 points.
-- * Portal-only extras (Scene+ Travel, CIBC Rewards Centre, BMO Blue Rewards
--   Travel) aren't counted.
-- * Desjardins Odyssey earns BONUSDOLLARS (1 = $1), so it's a cash back card.
-- * Conversion fee 2.5% where the page doesn't state it (Data to check);
--   both Scotia cards state no foreign transaction fee.
-- * Scotia Passport's minimum income is a range on the page ($60,000 to
--   $80,000); Anna uses $60,000.

insert into public.reward_programs (id, name, cents_per_point, value_basis, source_url, checked_on) values
 ('scene-plus', 'Scene+', 1.000, 'Issuer pages (Scotiabank Passport and Gold Amex, read Dec 18, 2026): 45,000 points = up to $450 toward travel, groceries and dining (100 points = $1). Account credit is lower (3,000 points = $20). Milesopedia reference Nov 3, 2026: 1 cent.', 'https://www.scotiabank.com/ca/en/personal/credit-cards/visa/passport-infinite-card.html', '2026-12-18'),
 ('mbna-rewards', 'MBNA Rewards', 1.000, 'Issuer page (MBNA Rewards World Elite, read Dec 18, 2026): travel 100 points = $1; cash and charity 120 points = $1. Milesopedia reference Nov 3, 2026: 1 cent.', 'https://www.mbna.ca/en/credit-cards/rewards/mbna-rewards-world-elite-mastercard', '2026-12-18'),
 ('nbc-a-la-carte', 'National Bank À la carte Rewards', 0.830, 'Issuer page (National Bank World Elite, read Dec 18, 2026): 10,000 points = $83 in travel discounts. Milesopedia reference Nov 3, 2026: 0.9 cents (0.83 to 1.0).', 'https://www.nbc.ca/personal/mastercard-credit-cards/world-elite.html', '2026-12-18'),
 ('cibc-aventura', 'CIBC Aventura', 1.000, 'No fixed rate on CIBC''s page; its airline chart gives more for flights. Milesopedia Nov 3, 2026: bookings 1 cent, reference 1 cent, airline chart up to 2.3 cents. Anna uses 1 cent, the low end of Dimitri''s 1 to 1.5 cent range (Dec 18, 2026).', 'https://milesopedia.com/en/points-miles-value-canada/', '2026-12-18'),
 ('bmo-rewards', 'BMO Rewards', 0.667, 'BMO''s eclipse Visa Infinite offer sheet: 150 points = $1 for travel. Milesopedia reference Nov 3, 2026: 0.67 cents.', 'https://www.bmo.com/pdf/private-banking-eclipse-visa-infinite-en.pdf', '2026-12-18'),
 ('bmo-blue-rewards', 'BMO Blue Rewards', 0.667, 'Issuer page (BMO Blue Rewards World Elite, read Dec 18, 2026): 1,500 points = $10 (150 points = $1). Milesopedia reference Nov 3, 2026: 0.67 cents.', 'https://www.bmo.com/en-ca/main/personal/credit-cards/bmo-blue-rewards-world-elite-mastercard/', '2026-12-18');

insert into public.cards (id, issuer, name, kind, program_id, annual_fee, income_personal, fx_fee_pct, welcome_points, welcome_cashback, welcome_min_spend, welcome_months, welcome_ends_on, apply_url, source_url, checked_on, choice_count, choice_rate, choice_categories) values
 ('scotia-passport-vi', 'Scotiabank', 'Passport Visa Infinite+', 'points', 'scene-plus', 150, 60000, 0, 35000, null, 10000, 6, '2027-01-03', 'https://www.scotiabank.com/ca/en/personal/credit-cards/visa/passport-infinite-card.html', 'https://www.scotiabank.com/ca/en/personal/credit-cards/visa/passport-infinite-card.html', '2026-12-18', null, null, null),
 ('scotia-gold-amex', 'Scotiabank', 'Gold American Express', 'points', 'scene-plus', 120, 12000, 0, 65000, null, 7500, 12, '2027-01-03', 'https://www.scotiabank.com/ca/en/personal/credit-cards/american-express/gold-card.html', 'https://www.scotiabank.com/ca/en/personal/credit-cards/american-express/gold-card.html', '2026-12-18', null, null, null),
 ('cibc-aventura-vi', 'CIBC', 'Aventura Visa Infinite', 'points', 'cibc-aventura', 139, 60000, 2.5, 35000, null, 3000, 4, null, 'https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/aventura-visa-infinite-card.html', 'https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/aventura-visa-infinite-card.html', '2026-12-18', null, null, null),
 ('mbna-rewards-we', 'MBNA', 'Rewards World Elite Mastercard', 'points', 'mbna-rewards', 120, 80000, 2.5, 20000, null, 2000, 3, null, 'https://www.mbna.ca/en/credit-cards/rewards/mbna-rewards-world-elite-mastercard', 'https://www.mbna.ca/en/credit-cards/rewards/mbna-rewards-world-elite-mastercard', '2026-12-18', null, null, null),
 ('nbc-world-elite', 'National Bank', 'World Elite Mastercard', 'points', 'nbc-a-la-carte', 150, 80000, 2.5, 5000, null, 5000, 3, '2027-03-31', 'https://www.nbc.ca/personal/mastercard-credit-cards/world-elite.html', 'https://www.nbc.ca/personal/mastercard-credit-cards/world-elite.html', '2026-12-18', null, null, null),
 ('desjardins-odyssey-we', 'Desjardins', 'Odyssey World Elite Mastercard', 'cashback', null, 130, 80000, 2.5, null, null, null, null, null, 'https://www.desjardins.com/en/credit-cards/odyssey-world-elite-mastercard.html', 'https://www.desjardins.com/en/credit-cards/odyssey-world-elite-mastercard.html', '2026-12-18', null, null, null),
 ('bmo-eclipse-vi', 'BMO', 'eclipse Visa Infinite', 'points', 'bmo-rewards', 120, 60000, 2.5, null, null, null, null, null, 'https://www.bmo.com/main/personal/credit-cards/bmo-eclipse-visa-infinite/', 'https://www.bmo.com/main/personal/credit-cards/bmo-eclipse-visa-infinite/', '2026-12-18', null, null, null),
 ('bmo-blue-rewards-we', 'BMO', 'Blue Rewards World Elite Mastercard', 'points', 'bmo-blue-rewards', 150, 80000, 2.5, null, null, null, null, null, 'https://www.bmo.com/en-ca/main/personal/credit-cards/bmo-blue-rewards-world-elite-mastercard/', 'https://www.bmo.com/en-ca/main/personal/credit-cards/bmo-blue-rewards-world-elite-mastercard/', '2026-12-18', null, null, null);

insert into public.card_earn_rates (card_id, category, rate, monthly_cap) values
 ('scotia-passport-vi', 'grocery', 2, null),
 ('scotia-passport-vi', 'dining', 2, null),
 ('scotia-passport-vi', 'entertainment', 2, null),
 ('scotia-passport-vi', 'transit', 2, null),
 ('scotia-passport-vi', 'flights', 1, null),
 ('scotia-passport-vi', 'hotels', 1, null),
 ('scotia-passport-vi', 'other', 1, null),
 ('scotia-gold-amex', 'grocery', 5, null),
 ('scotia-gold-amex', 'dining', 5, null),
 ('scotia-gold-amex', 'entertainment', 5, null),
 ('scotia-gold-amex', 'gas', 3, null),
 ('scotia-gold-amex', 'transit', 3, null),
 ('scotia-gold-amex', 'streaming', 3, null),
 ('scotia-gold-amex', 'flights', 1, null),
 ('scotia-gold-amex', 'hotels', 1, null),
 ('scotia-gold-amex', 'foreign', 1, null),
 ('scotia-gold-amex', 'other', 1, null),
 ('cibc-aventura-vi', 'grocery', 1.5, null),
 ('cibc-aventura-vi', 'gas', 1.5, null),
 ('cibc-aventura-vi', 'pharmacy', 1.5, null),
 ('cibc-aventura-vi', 'other', 1, null),
 ('mbna-rewards-we', 'grocery', 5, null),
 ('mbna-rewards-we', 'dining', 5, null),
 ('mbna-rewards-we', 'utilities', 5, null),
 ('mbna-rewards-we', 'other', 1, null),
 ('nbc-world-elite', 'grocery', 2, null),
 ('nbc-world-elite', 'dining', 2, null),
 ('nbc-world-elite', 'gas', 2, null),
 ('nbc-world-elite', 'utilities', 2, null),
 ('nbc-world-elite', 'other', 1, null),
 ('desjardins-odyssey-we', 'grocery', 3, null),
 ('desjardins-odyssey-we', 'dining', 3, null),
 ('desjardins-odyssey-we', 'entertainment', 2, null),
 ('desjardins-odyssey-we', 'transit', 2, null),
 ('desjardins-odyssey-we', 'flights', 2, null),
 ('desjardins-odyssey-we', 'hotels', 2, null),
 ('desjardins-odyssey-we', 'other', 1, null),
 ('bmo-eclipse-vi', 'grocery', 5, null),
 ('bmo-eclipse-vi', 'dining', 5, null),
 ('bmo-eclipse-vi', 'gas', 5, null),
 ('bmo-eclipse-vi', 'transit', 5, null),
 ('bmo-eclipse-vi', 'other', 1, null),
 ('bmo-blue-rewards-we', 'grocery', 2, null),
 ('bmo-blue-rewards-we', 'gas', 2, null),
 ('bmo-blue-rewards-we', 'other', 1, null);

insert into public.card_cap_groups (card_id, position, categories, annual_cap) values
 ('scotia-passport-vi', 1, array['grocery','dining','entertainment','transit'], 50000),
 ('scotia-gold-amex', 1, array['grocery','dining','entertainment','gas','transit','streaming'], 50000),
 ('cibc-aventura-vi', 1, array['grocery','gas','pharmacy'], 80000),
 ('mbna-rewards-we', 1, array['grocery'], 50000),
 ('mbna-rewards-we', 2, array['dining'], 50000),
 ('mbna-rewards-we', 3, array['utilities'], 50000),
 ('desjardins-odyssey-we', 1, array['grocery'], 10000),
 ('desjardins-odyssey-we', 2, array['dining'], 6000),
 ('desjardins-odyssey-we', 3, array['flights','hotels'], 20000);

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('scotia-passport-vi', 'card added', null, 'first load, verified on issuer page', 'https://www.scotiabank.com/ca/en/personal/credit-cards/visa/passport-infinite-card.html'),
 ('scotia-gold-amex', 'card added', null, 'first load, verified on issuer page', 'https://www.scotiabank.com/ca/en/personal/credit-cards/american-express/gold-card.html'),
 ('cibc-aventura-vi', 'card added', null, 'first load, verified on issuer page', 'https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/aventura-visa-infinite-card.html'),
 ('mbna-rewards-we', 'card added', null, 'first load, verified on issuer page', 'https://www.mbna.ca/en/credit-cards/rewards/mbna-rewards-world-elite-mastercard'),
 ('nbc-world-elite', 'card added', null, 'first load, verified on issuer page', 'https://www.nbc.ca/personal/mastercard-credit-cards/world-elite.html'),
 ('desjardins-odyssey-we', 'card added', null, 'first load, verified on issuer page', 'https://www.desjardins.com/en/credit-cards/odyssey-world-elite-mastercard.html'),
 ('bmo-eclipse-vi', 'card added', null, 'first load, verified on issuer page', 'https://www.bmo.com/main/personal/credit-cards/bmo-eclipse-visa-infinite/'),
 ('bmo-blue-rewards-we', 'card added', null, 'first load, verified on issuer page', 'https://www.bmo.com/en-ca/main/personal/credit-cards/bmo-blue-rewards-world-elite-mastercard/');
