-- Ten more widely held Canadian cards, prepared Dec 21, 2026, each read on
-- the issuer's own page (legal footnotes included) with the Firecrawl
-- connector on Dec 21, 2026. Only what the page states is recorded; a field
-- the page doesn't state is null, or follows the rule already used for that
-- issuer (noted per card). Additive only: new rows, no update or delete.
--
-- CIBC Dividend Visa (cibc.com/.../dividend-visa-card.html):
-- * $0 fee. Minimum income $15,000 household (no personal figure, so
--   income_personal is null).
-- * 2% groceries; 1% gas, EV charging, transportation, dining, recurring
--   payments (modelled as utilities and streaming, as for the Dividend Visa
--   Infinite) and CIBC by Expedia travel (not a category in Anna); 0.5% on the
--   rest. "No limit on the total cash back you can earn": no cap.
-- * No welcome offer on the page.
-- * Conversion fee 2.5%: CIBC summary of annual interest rates and fees (all
--   CIBC cards, read Dec 19, 2026, docs/CARD-UNIVERSE.md).
--
-- CIBC Aeroplan Visa Infinite (cibc.com/.../aeroplan-visa-infinite-card.html):
-- * $139 fee today; the page says it becomes $159 on January 12, 2027 (the
--   data steward updates it that day). Minimum income $60,000 personal or
--   $100,000 household. First-year fee rebate ($139) for accounts approved
--   from Nov 16, 2026.
-- * 1.5 points per $1 on gas, EV charging, groceries and Air Canada, on the
--   first $80,000 of net annual purchases ("the $80,000 limit"), then 1;
--   1 point per $1 elsewhere. Modelled like the TD Aeroplan cards: one
--   $80,000 cap shared by groceries and gas. Air Canada and Hyatt aren't
--   modelled.
-- * Welcome: 10,000 points on first purchase plus 15,000 at $6,000 in the
--   first 6 statements: Anna counts 25,000 at $6,000 in 6 months. The 25,000
--   anniversary bonus ($12,000 in 12 months) isn't counted. No end date.
-- * Conversion fee 2.5%: CIBC fee summary.
--
-- CIBC Aeroplan Visa (cibc.com/.../aeroplan-visa-card.html):
-- * $0 fee. Minimum income $15,000 household (income_personal null).
-- * 1 point per $1 on gas, EV charging, groceries and Air Canada on the first
--   $40,000 of net annual purchases; 1 point per $1.50 (0.667) elsewhere.
--   One $40,000 cap shared by groceries and gas, as above.
-- * Welcome: 2,500 on first purchase plus 2,500 at $1,500 in the first
--   4 statements: Anna counts 5,000 at $1,500 in 4 months. The 5,000
--   anniversary bonus isn't counted.
-- * Conversion fee 2.5%: CIBC fee summary.
--
-- BMO CashBack World Elite Mastercard (bmo.com/.../bmo-cashback-world-elite-mastercard/):
-- * $139 fee, waived in the first year. Minimum income $80,000 personal or
--   $150,000 household.
-- * 5% groceries up to $500 a statement, 4% transit up to $300, 3% gas and EV
--   charging up to $300, 2% recurring bills up to $500 (FAQ footnotes on the
--   page); 1% on the rest and above those limits. Recurring bills modelled as
--   utilities only (one $500 limit can't be split across two categories).
-- * Welcome: "up to 15% cash back in your first 3 months, up to $375"; the
--   spend tiers aren't on the page, so it isn't counted (as for BMO's other
--   cards, docs/CARD-UNIVERSE.md).
-- * Conversion fee 2.5%: BMO's fee sheet (only eclipse VI Privilege is 0%).
--
-- TD Cash Back Visa Card (td.com/.../cash-back-visa-card; rates current as of
-- Sep 1, 2026):
-- * $0 fee. No minimum income on the page.
-- * 1% on groceries, gas and EV charging, public transit, and recurring bills
--   plus streaming, digital gaming and media; each of the four on the first
--   $5,000 a year (footnote 2), then 0.5%. 0.5% on the rest.
-- * No welcome offer on the page.
-- * Conversion fee: not on the page; TD's usual 2.5% (Data to check).
--
-- Scotia Momentum No-Fee Visa (scotiabank.com/.../momentum-no-fee-card.html):
-- * $0 fee. No minimum income on the page.
-- * 1% on groceries, food delivery, drugstores, gas, EV charging, transit,
--   rideshare and recurring bill payments, up to an annual spend limit of
--   $15,000 (Legal 02; read as one shared limit, the cautious reading), then
--   0.5%. Restaurants other than delivery earn 0.5%. Streaming counted at 1%
--   as a recurring subscription (the page lists it).
-- * Welcome: 5% on the first $2,000 in 3 months for accounts opened Nov 2,
--   2026 to Apr 30, 2027. The 5% includes the regular rate, so the bonus is
--   at most 4% of $2,000 = $80 (the cautious reading, as the Momentum Visa
--   Infinite's $120). The page's top banner still shows last year's dates;
--   the legal text's 2027 dates are used.
-- * Conversion fee: not on the page; Scotiabank's 2.5% (fees page, as for the
--   Momentum Visa Infinite; Data to check).
--
-- Scotiabank Scene+ Visa (scotiabank.com/.../scene-card.html):
-- * $0 fee. 1 Scene+ point per $1 on everything; 2 at Sobeys-family grocers,
--   Home Hardware and Cineplex is store-specific, so not counted.
-- * Welcome: 2,500 points at $500 plus 7,500 at $1,500 in the first 3 months
--   = 10,000 at $1,500 in 3 months, accounts opened Nov 2, 2026 to
--   Apr 30, 2027. Scene+ at 1 cent (existing program).
-- * Conversion fee: not on the page; 2.5% (Data to check).
--
-- RBC ION Visa (rbcroyalbank.com/credit-cards/rewards/rbc-ion-visa.html):
-- * $0 fee. 1.5 Avion points per $1 on groceries, rides and transit, gas, EV
--   charging, streaming, digital gaming and subscriptions; 1 per $1 on the
--   rest, pre-authorized bills included. No cap stated.
-- * Welcome: 3,500 points on approval plus 3,500 at $500 in 3 months =
--   7,000 at $500 in 3 months, apply by Jan 12, 2027. The page values 7,000
--   points at $50 in gift cards, matching the existing rbc-avion-ion value.
-- * Conversion fee: not on the page; 2.5% as for ION+ (Data to check).
--
-- MBNA Rewards Platinum Plus Mastercard (mbna.ca/.../mbna-rewards-mastercard):
-- * $0 fee. 2 points per $1 on restaurants, groceries, digital media,
--   memberships and household utilities, up to $10,000 a year per category;
--   1 point per $1 elsewhere. The 4 points for the first 90 days and the
--   birthday bonus aren't counted. Memberships aren't a category in Anna.
-- * Point value: this page says travel 100 points = $1 and cash 200 points
--   = $1, so a new program row values them at 0.5 cents (cash), with 1 cent
--   as the travel high end. The World Elite card's program keeps its value.
-- * Welcome: 5,000 points at $500 in 90 days; the 5,000 paperless bonus
--   isn't counted.
-- * Conversion fee: not on the page; 2.5% (Data to check).
--
-- Rogers Red Mastercard (rogersbank.com/en/rogers_red_mastercard_details/):
-- * $0 fee. 1% on eligible purchases without a Rogers service (2% with one,
--   5% on Rogers purchases, 2% in U.S. dollars without one; accelerated rates
--   on the first $16,000 a year, base 1%). Anna counts 1% everywhere, as for
--   the Rogers Red World Elite.
-- * Conversion fee 2.5%: stated in the page's footnote 1.
--
-- Perk values are Anna's conservative estimates; only perks each page names.

insert into public.reward_programs (id, name, cents_per_point, cents_per_point_high, value_basis, source_url, checked_on) values
 ('mbna-rewards-pp', 'MBNA Rewards (Platinum Plus)', 0.500, 1.000, 'Issuer page (MBNA Rewards Platinum Plus, read Dec 21, 2026): cash and charity 200 points = $1 (0.5 cents), travel 100 points = $1 (1 cent). Anna uses the cash value.', 'https://www.mbna.ca/en/credit-cards/rewards/mbna-rewards-mastercard', '2026-12-21');

insert into public.cards (id, issuer, name, kind, program_id, annual_fee, income_personal, fx_fee_pct, welcome_points, welcome_cashback, welcome_min_spend, welcome_months, welcome_ends_on, first_year_fee_waived, apply_url, source_url, checked_on, choice_count, choice_rate, choice_categories) values
 ('cibc-dividend-visa', 'CIBC', 'Dividend Visa Card', 'cashback', null, 0, null, 2.5, null, null, null, null, null, false, 'https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/dividend-visa-card.html', 'https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/dividend-visa-card.html', '2026-12-21', null, null, null),
 ('cibc-aeroplan-vi', 'CIBC', 'Aeroplan Visa Infinite Card', 'points', 'aeroplan', 139, 60000, 2.5, 25000, null, 6000, 6, null, true, 'https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/aeroplan-visa-infinite-card.html', 'https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/aeroplan-visa-infinite-card.html', '2026-12-21', null, null, null),
 ('cibc-aeroplan-visa', 'CIBC', 'Aeroplan Visa Card', 'points', 'aeroplan', 0, null, 2.5, 5000, null, 1500, 4, null, false, 'https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/aeroplan-visa-card.html', 'https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/aeroplan-visa-card.html', '2026-12-21', null, null, null),
 ('bmo-cashback-we', 'BMO', 'CashBack World Elite Mastercard', 'cashback', null, 139, 80000, 2.5, null, null, null, null, null, true, 'https://www.bmo.com/en-ca/main/personal/credit-cards/bmo-cashback-world-elite-mastercard/', 'https://www.bmo.com/en-ca/main/personal/credit-cards/bmo-cashback-world-elite-mastercard/', '2026-12-21', null, null, null),
 ('td-cash-back-visa', 'TD', 'Cash Back Visa Card', 'cashback', null, 0, null, 2.5, null, null, null, null, null, false, 'https://www.td.com/ca/en/personal-banking/products/credit-cards/cash-back/cash-back-visa-card', 'https://www.td.com/ca/en/personal-banking/products/credit-cards/cash-back/cash-back-visa-card', '2026-12-21', null, null, null),
 ('scotia-momentum-no-fee', 'Scotiabank', 'Scotia Momentum No-Fee Visa Card', 'cashback', null, 0, null, 2.5, null, 80, 2000, 3, '2027-04-30', false, 'https://www.scotiabank.com/ca/en/personal/credit-cards/visa/momentum-no-fee-card.html', 'https://www.scotiabank.com/ca/en/personal/credit-cards/visa/momentum-no-fee-card.html', '2026-12-21', null, null, null),
 ('scotia-scene-visa', 'Scotiabank', 'Scene+ Visa Card', 'points', 'scene-plus', 0, null, 2.5, 10000, null, 1500, 3, '2027-04-30', false, 'https://www.scotiabank.com/ca/en/personal/credit-cards/visa/scene-card.html', 'https://www.scotiabank.com/ca/en/personal/credit-cards/visa/scene-card.html', '2026-12-21', null, null, null),
 ('rbc-ion-visa', 'RBC', 'ION Visa', 'points', 'rbc-avion-ion', 0, null, 2.5, 7000, null, 500, 3, '2027-01-12', false, 'https://www.rbcroyalbank.com/credit-cards/rewards/rbc-ion-visa.html', 'https://www.rbcroyalbank.com/credit-cards/rewards/rbc-ion-visa.html', '2026-12-21', null, null, null),
 ('mbna-rewards-pp', 'MBNA', 'Rewards Platinum Plus Mastercard', 'points', 'mbna-rewards-pp', 0, null, 2.5, 5000, null, 500, 3, null, false, 'https://www.mbna.ca/en/credit-cards/rewards/mbna-rewards-mastercard', 'https://www.mbna.ca/en/credit-cards/rewards/mbna-rewards-mastercard', '2026-12-21', null, null, null),
 ('rogers-red-mc', 'Rogers Bank', 'Rogers Red Mastercard', 'cashback', null, 0, null, 2.5, null, null, null, null, null, false, 'https://www.rogersbank.com/en/rogers_red_mastercard_details/', 'https://www.rogersbank.com/en/rogers_red_mastercard_details/', '2026-12-21', null, null, null);

insert into public.card_earn_rates (card_id, category, rate, monthly_cap) values
 ('cibc-dividend-visa', 'grocery', 2, null),
 ('cibc-dividend-visa', 'gas', 1, null),
 ('cibc-dividend-visa', 'transit', 1, null),
 ('cibc-dividend-visa', 'dining', 1, null),
 ('cibc-dividend-visa', 'utilities', 1, null),
 ('cibc-dividend-visa', 'streaming', 1, null),
 ('cibc-dividend-visa', 'other', 0.5, null),
 ('cibc-aeroplan-vi', 'grocery', 1.5, null),
 ('cibc-aeroplan-vi', 'gas', 1.5, null),
 ('cibc-aeroplan-vi', 'other', 1, null),
 ('cibc-aeroplan-visa', 'grocery', 1, null),
 ('cibc-aeroplan-visa', 'gas', 1, null),
 ('cibc-aeroplan-visa', 'other', 0.667, null),
 ('bmo-cashback-we', 'grocery', 5, 500),
 ('bmo-cashback-we', 'transit', 4, 300),
 ('bmo-cashback-we', 'gas', 3, 300),
 ('bmo-cashback-we', 'utilities', 2, 500),
 ('bmo-cashback-we', 'other', 1, null),
 ('td-cash-back-visa', 'grocery', 1, null),
 ('td-cash-back-visa', 'gas', 1, null),
 ('td-cash-back-visa', 'transit', 1, null),
 ('td-cash-back-visa', 'utilities', 1, null),
 ('td-cash-back-visa', 'streaming', 1, null),
 ('td-cash-back-visa', 'other', 0.5, null),
 ('scotia-momentum-no-fee', 'grocery', 1, null),
 ('scotia-momentum-no-fee', 'gas', 1, null),
 ('scotia-momentum-no-fee', 'transit', 1, null),
 ('scotia-momentum-no-fee', 'pharmacy', 1, null),
 ('scotia-momentum-no-fee', 'utilities', 1, null),
 ('scotia-momentum-no-fee', 'streaming', 1, null),
 ('scotia-momentum-no-fee', 'other', 0.5, null),
 ('scotia-scene-visa', 'other', 1, null),
 ('rbc-ion-visa', 'grocery', 1.5, null),
 ('rbc-ion-visa', 'gas', 1.5, null),
 ('rbc-ion-visa', 'transit', 1.5, null),
 ('rbc-ion-visa', 'streaming', 1.5, null),
 ('rbc-ion-visa', 'other', 1, null),
 ('mbna-rewards-pp', 'grocery', 2, null),
 ('mbna-rewards-pp', 'dining', 2, null),
 ('mbna-rewards-pp', 'streaming', 2, null),
 ('mbna-rewards-pp', 'utilities', 2, null),
 ('mbna-rewards-pp', 'other', 1, null),
 ('rogers-red-mc', 'other', 1, null);

insert into public.card_cap_groups (card_id, position, categories, annual_cap) values
 ('cibc-aeroplan-vi', 1, array['grocery','gas'], 80000),
 ('cibc-aeroplan-visa', 1, array['grocery','gas'], 40000),
 ('td-cash-back-visa', 1, array['grocery'], 5000),
 ('td-cash-back-visa', 2, array['gas'], 5000),
 ('td-cash-back-visa', 3, array['transit'], 5000),
 ('td-cash-back-visa', 4, array['utilities','streaming'], 5000),
 ('scotia-momentum-no-fee', 1, array['grocery','gas','transit','pharmacy','utilities','streaming'], 15000),
 ('mbna-rewards-pp', 1, array['grocery'], 10000),
 ('mbna-rewards-pp', 2, array['dining'], 10000),
 ('mbna-rewards-pp', 3, array['streaming'], 10000),
 ('mbna-rewards-pp', 4, array['utilities'], 10000);

insert into public.card_perks (card_id, label_en, label_fr, est_value, condition) values
 ('cibc-dividend-visa', 'Purchase security and extended protection', 'Assurance protection des achats et garantie prolongée', 10, 'always'),
 ('cibc-aeroplan-vi', 'Mobile device insurance', 'Assurance appareils mobiles', 15, 'always'),
 ('cibc-aeroplan-vi', 'Travel medical, trip cancellation, flight delay and baggage insurance', 'Assurance soins médicaux en voyage, annulation de voyage, retard de vol et bagages', 40, 'travel'),
 ('cibc-aeroplan-vi', 'Free first checked bag on Air Canada', 'Premier bagage enregistré gratuit sur Air Canada', 30, 'flights'),
 ('cibc-aeroplan-visa', 'Purchase security and extended protection', 'Assurance protection des achats et garantie prolongée', 10, 'always'),
 ('cibc-aeroplan-visa', 'Rental car collision and loss damage insurance', 'Assurance collision et dommages pour véhicules de location', 15, 'travel'),
 ('bmo-cashback-we', 'Roadside assistance', 'Assistance routière', 25, 'always'),
 ('bmo-cashback-we', 'Travel medical insurance for trips up to 8 days', 'Assurance soins médicaux en voyage pour les séjours de 8 jours ou moins', 20, 'travel'),
 ('bmo-cashback-we', 'Purchase security and extended warranty', 'Protection des achats et garantie prolongée', 10, 'always'),
 ('td-cash-back-visa', 'Purchase security and extended warranty', 'Protection des achats et garantie prolongée', 10, 'always'),
 ('mbna-rewards-pp', 'Mobile device insurance (up to $1,000)', 'Assurance appareils mobiles (jusqu''à 1 000 $)', 15, 'always'),
 ('mbna-rewards-pp', 'Purchase assurance and extended warranty', 'Assurance achats et garantie prolongée', 10, 'always');

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('cibc-dividend-visa', 'card added', null, 'first load, verified on issuer page', 'https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/dividend-visa-card.html'),
 ('cibc-aeroplan-vi', 'card added', null, 'first load, verified on issuer page; fee becomes $159 on Jan 12, 2027', 'https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/aeroplan-visa-infinite-card.html'),
 ('cibc-aeroplan-visa', 'card added', null, 'first load, verified on issuer page', 'https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/aeroplan-visa-card.html'),
 ('bmo-cashback-we', 'card added', null, 'first load, verified on issuer page', 'https://www.bmo.com/en-ca/main/personal/credit-cards/bmo-cashback-world-elite-mastercard/'),
 ('td-cash-back-visa', 'card added', null, 'first load, verified on issuer page', 'https://www.td.com/ca/en/personal-banking/products/credit-cards/cash-back/cash-back-visa-card'),
 ('scotia-momentum-no-fee', 'card added', null, 'first load, verified on issuer page', 'https://www.scotiabank.com/ca/en/personal/credit-cards/visa/momentum-no-fee-card.html'),
 ('scotia-scene-visa', 'card added', null, 'first load, verified on issuer page', 'https://www.scotiabank.com/ca/en/personal/credit-cards/visa/scene-card.html'),
 ('rbc-ion-visa', 'card added', null, 'first load, verified on issuer page', 'https://www.rbcroyalbank.com/credit-cards/rewards/rbc-ion-visa.html'),
 ('mbna-rewards-pp', 'card added', null, 'first load, verified on issuer page; program mbna-rewards-pp at 0.5 cents (cash)', 'https://www.mbna.ca/en/credit-cards/rewards/mbna-rewards-mastercard'),
 ('rogers-red-mc', 'card added', null, 'first load, verified on issuer page', 'https://www.rogersbank.com/en/rogers_red_mastercard_details/');
