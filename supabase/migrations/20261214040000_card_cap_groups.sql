-- Yearly spending limits shared by several bonus categories of one card
-- (e.g. "4% on the first $20,000 a year at grocery stores and gas stations").
-- anna:public-reference card_cap_groups

create table public.card_cap_groups (
  card_id text not null references public.cards (id) on delete cascade,
  position smallint not null check (position between 1 and 10),
  categories text[] not null check (
    cardinality(categories) between 1 and 13
    and categories <@ array['grocery','dining','gas','transit','pharmacy','streaming','online','utilities','flights','hotels','foreign','entertainment','other']
  ),
  annual_cap numeric(10, 2) not null check (annual_cap >= 0),
  primary key (card_id, position)
);

alter table public.card_cap_groups enable row level security;
revoke all on public.card_cap_groups from anon, authenticated;
grant select on public.card_cap_groups to anon, authenticated;
create policy "card_cap_groups: public read" on public.card_cap_groups for select to anon, authenticated using (true);
