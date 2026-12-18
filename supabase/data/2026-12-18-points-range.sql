-- Travel point range, Dec 18, 2026. Dimitri: "The official figure is 1 to
-- 1.5 cents a point based on opportunities and what exists" and "Show the
-- range". The high end (1.5 cents) is backed for these four programs by
-- Milesopedia's Nov 3, 2026 values (https://milesopedia.com/en/points-miles-value-canada/):
-- Aeroplan economy flights 1.5, reference 2.0; RBC Avion reference 1.7;
-- CIBC Aventura airline chart 2.3; Amex Membership Rewards reference 1.7.
-- Fixed-value programs (Scene+, MBNA, National Bank, BMO, ION) stay single.

update public.reward_programs set cents_per_point_high = 1.5,
  value_basis = value_basis || ' Range: 1 to 1.5 cents; 1.5 when points go to flights (Dimitri, Dec 18, 2026; Milesopedia Nov 3, 2026: economy flights 1.5, reference 2.0).'
  where id = 'aeroplan';
update public.reward_programs set cents_per_point_high = 1.5,
  value_basis = value_basis || ' Range: 1 to 1.5 cents; 1.5 when points go to flights (Dimitri, Dec 18, 2026; Milesopedia Nov 3, 2026: reference 1.7).'
  where id in ('rbc-avion-elite', 'amex-mr-ca');
update public.reward_programs set cents_per_point_high = 1.5,
  value_basis = value_basis || ' Range: 1 to 1.5 cents; 1.5 when points go to flights (Milesopedia Nov 3, 2026: airline chart up to 2.3).'
  where id = 'cibc-aventura';
