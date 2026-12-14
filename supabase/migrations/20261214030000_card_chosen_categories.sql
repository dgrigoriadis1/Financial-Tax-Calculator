-- Cards where the cardholder picks their own bonus categories.
alter table public.cards
  add column choice_count smallint check (choice_count between 1 and 13),
  add column choice_rate numeric(6, 3) check (choice_rate >= 0),
  add column choice_categories text[];
