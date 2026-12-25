-- Announced annual fee changes, from each issuer's own page:
-- * TD Aeroplan Visa Infinite: "The annual fee will be increasing [from $139]
--   to $159 for the Primary Cardholder", effective January 25, 2027 (TD's
--   Aeroplan Visa Infinite FAQ, read Dec 24, 2026).
-- * CIBC Aeroplan Visa Infinite: annual fee from $139 to $159 on January 12,
--   2027 (CIBC's card page, read Dec 21, 2026; docs/STATUS.md "Data to check").
update public.cards set next_annual_fee = 159, next_fee_from = '2027-01-25' where id = 'td-aeroplan-vi';
update public.cards set next_annual_fee = 159, next_fee_from = '2027-01-12' where id = 'cibc-aeroplan-vi';

insert into public.card_data_changes (card_id, field, old_value, new_value, source_url) values
  ('td-aeroplan-vi', 'next_annual_fee', null, '159 from 2027-01-25', 'https://www.td.com/ca/en/personal-banking/products/credit-cards/aeroplan/aeroplan-visa-infinite-card-faq'),
  ('cibc-aeroplan-vi', 'next_annual_fee', null, '159 from 2027-01-12', (select source_url from public.cards where id = 'cibc-aeroplan-vi'));
