-- First new-client offers (idea 56), each read on the institution's own terms
-- or offer page on Dec 26, 2026. Run after migration 20261226090000_bank_offers.sql.
--
-- * Wealthsimple Credit Card 555 Cash Back Welcome Offer: by invitation, from
--   Sept 29, 2026 12:01 AM ET, no end date stated. 5% total cash back for 35
--   days after approval, on the first $10,000 of net purchases.
--   https://help.wealthsimple.com/hc/en-ca/articles/56029868745499-Wealthsimple-Credit-Card-555-Cash-Back-Welcome-Offer
-- * Tangerine New Client Two Rate Savings Offer: client number created July 28,
--   2026 to March 31, 2027; 4.50% (Savings, US$ Savings) and 5.00% (TFSA, RSP,
--   RIF Savings) for 153 days, up to $1,000,000.
--   https://www.tangerine.ca/en/offers/special-offer/terms-and-conditions/5f24908642e0d2f15edf1ea8c3cff24f2dac3f06?dd=UFI7NC41MDtyL0JQUjs1LjAwO3IvQ1NEOzIwMjYsNiwyODtkL0NFRDsyMDI3LDIsMzE7ZA==
-- * Simplii No Fee Chequing Account welcome offer: $350 with an eligible direct
--   deposit of $100 or more for 4 straight months within 150 days; offer ends
--   January 31, 2027. https://www.simplii.com/en/bank-accounts/no-fee-chequing.html
--   (the 150-day window is on https://www.simplii.com/en/special-offers/no-fee-chequing-account.html)
--
-- Not loaded: Wealthsimple's Savings 555 Interest Boost (invitations ran Sept 29
-- to Oct 19, 2026, with 30 days to open and fund, so it closed to new clients
-- in November 2026); EQ Bank and Simplii's savings rate (no new-client terms
-- with dates confirmed on their own pages in this read).

insert into public.bank_offers (id, institution, kind, title_en, title_fr, gets_en, gets_fr, eligibility_en, eligibility_fr, cap, cap_basis, length_days, starts_on, ends_on, terms_url, checked_on) values
  ('wealthsimple-card-555', 'wealthsimple', 'card',
   'Wealthsimple credit card welcome boost',
   'Bonification de bienvenue de la carte de crédit Wealthsimple',
   '5% total cash back for 35 days after approval for a Wealthsimple Visa Infinite, Visa Infinite+ or Visa Infinite Privilege card: the card''s own rate plus a boost to 5%.',
   '5 % de remise totale pendant 35 jours après l''approbation d''une carte Visa Infinite, Visa Infinite+ ou Visa Infinite Privilège de Wealthsimple : le taux de la carte plus une bonification jusqu''à 5 %.',
   'By invitation only. New Wealthsimple clients who have never held a Wealthsimple credit card, living in Canada (Quebec included) and of the age of majority. Approval within 30 days of the invitation. Closing the card within 180 days after the boost ends lets Wealthsimple take the boost back.',
   'Sur invitation seulement. Nouveaux clients de Wealthsimple qui n''ont jamais eu de carte de crédit Wealthsimple, résidents du Canada (Québec compris) et majeurs. Approbation dans les 30 jours suivant l''invitation. Si la carte est fermée dans les 180 jours suivant la fin de la bonification, Wealthsimple peut la reprendre.',
   10000, 'purchases', 35, '2026-09-29', null,
   'https://help.wealthsimple.com/hc/en-ca/articles/56029868745499-Wealthsimple-Credit-Card-555-Cash-Back-Welcome-Offer', '2026-12-26'),
  ('tangerine-savings-450', 'tangerine', 'savings',
   'Tangerine new client savings rate',
   'Taux d''épargne pour nouveaux clients de Tangerine',
   '4.50% interest for 5 months (153 days) on deposits to Tangerine Savings and US$ Savings Accounts.',
   '4,50 % d''intérêt pendant 5 mois (153 jours) sur les dépôts dans les comptes d''épargne et comptes d''épargne en $ US de Tangerine.',
   'New Tangerine clients whose client number is created from July 28, 2026 to March 31, 2027, with an eligible savings account opened within 60 days. Primary account holder only. One 5-month period, shared with the registered rate, starts with the first eligible account. Not combined with other promotional savings rates.',
   'Nouveaux clients de Tangerine dont le numéro de client est créé du 28 juillet 2026 au 31 mars 2027, avec un compte d''épargne admissible ouvert dans les 60 jours. Titulaire principal seulement. Une seule période de 5 mois, partagée avec le taux enregistré, commence avec le premier compte admissible. Ne se combine pas avec d''autres taux d''épargne promotionnels.',
   1000000, 'deposits', 153, '2026-07-28', '2027-03-31',
   'https://www.tangerine.ca/en/offers/special-offer/terms-and-conditions/5f24908642e0d2f15edf1ea8c3cff24f2dac3f06?dd=UFI7NC41MDtyL0JQUjs1LjAwO3IvQ1NEOzIwMjYsNiwyODtkL0NFRDsyMDI3LDIsMzE7ZA==', '2026-12-26'),
  ('tangerine-registered-500', 'tangerine', 'savings',
   'Tangerine new client registered savings rate',
   'Taux d''épargne enregistrée pour nouveaux clients de Tangerine',
   '5.00% interest for 5 months (153 days) on deposits to Tangerine TFSA, RSP and RIF Savings Accounts, up to $1,000,000 for each account type.',
   '5,00 % d''intérêt pendant 5 mois (153 jours) sur les dépôts dans les comptes d''épargne CELI, REER et FERR de Tangerine, jusqu''à 1 000 000 $ par type de compte.',
   'New Tangerine clients whose client number is created from July 28, 2026 to March 31, 2027, with an eligible registered savings account opened within 60 days. Primary account holder only. CRA contribution limits apply. One 5-month period, shared with the non-registered rate, starts with the first eligible account.',
   'Nouveaux clients de Tangerine dont le numéro de client est créé du 28 juillet 2026 au 31 mars 2027, avec un compte d''épargne enregistré admissible ouvert dans les 60 jours. Titulaire principal seulement. Les plafonds de cotisation de l''ARC s''appliquent. Une seule période de 5 mois, partagée avec le taux non enregistré, commence avec le premier compte admissible.',
   1000000, 'deposits', 153, '2026-07-28', '2027-03-31',
   'https://www.tangerine.ca/en/offers/special-offer/terms-and-conditions/5f24908642e0d2f15edf1ea8c3cff24f2dac3f06?dd=UFI7NC41MDtyL0JQUjs1LjAwO3IvQ1NEOzIwMjYsNiwyODtkL0NFRDsyMDI3LDIsMzE7ZA==', '2026-12-26'),
  ('simplii-chequing-350', 'simplii', 'chequing',
   'Simplii No Fee Chequing Account welcome offer',
   'Offre de bienvenue du Compte-chèques sans frais Simplii',
   '$350 cash once an eligible direct deposit of $100 or more lands in a new No Fee Chequing Account for 4 months in a row, within 150 days.',
   '350 $ en argent une fois qu''un dépôt direct admissible de 100 $ ou plus arrive dans un nouveau Compte-chèques sans frais 4 mois de suite, dans un délai de 150 jours.',
   'New Simplii clients who open a No Fee Chequing Account. The cash is deposited within 3 business days of meeting every condition.',
   'Nouveaux clients de Simplii qui ouvrent un Compte-chèques sans frais. L''argent est déposé dans les 3 jours ouvrables suivant le respect de toutes les conditions.',
   350, 'bonus', 150, null, '2027-01-31',
   'https://www.simplii.com/en/bank-accounts/no-fee-chequing.html', '2026-12-26')
on conflict (id) do update set
  institution = excluded.institution, kind = excluded.kind,
  title_en = excluded.title_en, title_fr = excluded.title_fr,
  gets_en = excluded.gets_en, gets_fr = excluded.gets_fr,
  eligibility_en = excluded.eligibility_en, eligibility_fr = excluded.eligibility_fr,
  cap = excluded.cap, cap_basis = excluded.cap_basis, length_days = excluded.length_days,
  starts_on = excluded.starts_on, ends_on = excluded.ends_on,
  terms_url = excluded.terms_url, checked_on = excluded.checked_on, active = true;
