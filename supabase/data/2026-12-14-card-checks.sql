-- Card checks, Dec 14, 2026, by the data steward. Each block is the SQL that ran.

-- 1. Amex Cobalt groceries.
-- Source: Amex Canada Cobalt Card FAQ and terms page
-- (https://www.americanexpress.com/en-ca/support/cobalt-card/faqs/, read
-- Dec 14, 2026; the page shows no date). It says 5X covers "eligible
-- restaurants, bars, cafes, grocery stores, and food delivery in Canada",
-- with stand-alone grocery stores in the terms, "up to a combined maximum of
-- $2,500 in net purchases posted to your account monthly", then 1X.
-- A second terms block on the same page states a $30,000 yearly combined
-- maximum. Anna enters spending as a typical month, so both read the same:
-- one shared $30,000 yearly cap on dining and groceries.

insert into public.card_earn_rates (card_id, category, rate, monthly_cap) values
 ('amex-cobalt', 'grocery', 5, null);

insert into public.card_cap_groups (card_id, position, categories, annual_cap) values
 ('amex-cobalt', 1, array['dining','grocery'], 30000);

update public.cards set checked_on = '2026-12-14' where id = 'amex-cobalt';

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('amex-cobalt', 'grocery earn rate', '1X (not confirmed)', '5X, shared $2,500 a month cap with dining', 'https://www.americanexpress.com/en-ca/support/cobalt-card/faqs/');

-- 2. Amex SimplyCash Preferred cap. Source: SimplyCash Cardmember Agreement
-- (online version, September 2026 notice), read Dec 14, 2026: 4% on gas with
-- no cap stated; 4% on groceries "up to a maximum of $30,000 in purchases ...
-- (equal to $1,200 cash back) annually", then 2%. Gas doesn't share the cap.
-- The 2.5% conversion fee is in the information box, which isn't in that
-- file, so it stays as loaded and still needs that box.

update public.card_cap_groups set categories = array['grocery']
 where card_id = 'amex-simplycash-preferred' and position = 1;
update public.cards set checked_on = '2026-12-14' where id = 'amex-simplycash-preferred';
insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('amex-simplycash-preferred', 'cap group', 'gas and grocery share $30,000 a year', 'grocery only, $30,000 a year; gas has no cap', 'https://www.americanexpress.com/content/dam/amex/ca/en/legal/cardmember-agreement/pdf/Sep-2026-CMA-FCAC-Buckslip/50464123-50498176-0926-Simplycash-Online-CMA-EN.pdf');

-- 3. BMO CashBack Mastercard conversion fee. Source: "Important information
-- about BMO Credit Cards" (CC190-COB, 11-26, valid as of Nov 2, 2026): 2.50%
-- on purchases, no exception for this card. The stored 2.5 was already right;
-- this logs the card-level source.

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
 ('bmo-cashback-mc', 'fx fee confirmed', '2.5% from general fees page', '2.50% from BMO credit card disclosure CC190-COB (11-26), valid Nov 2, 2026', 'https://www.bmo.com/pdf/PDF_MC%207613%20COB_insert_E.pdf');
