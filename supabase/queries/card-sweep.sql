-- Baseline for the weekly card sweep (docs/DATA-REFRESH.md, section 6).
-- Read-only. One row per active card: what Anna holds today, to compare with
-- the issuer's page. Run with the Supabase connector's SQL tool.
select
  c.id,
  c.issuer,
  c.name,
  c.source_url,
  c.checked_on,
  current_date - c.checked_on as days_since_check,
  c.annual_fee,
  c.income_personal,
  c.fx_fee_pct,
  c.welcome_points,
  c.welcome_cashback,
  c.welcome_min_spend,
  c.welcome_months,
  c.welcome_ends_on,
  c.first_year_fee_waived,
  c.program_id,
  (select string_agg(e.category || ' ' || e.rate || coalesce(' cap ' || e.monthly_cap, ''), ', ' order by e.category)
     from public.card_earn_rates e where e.card_id = c.id) as earn,
  (select string_agg(array_to_string(g.categories, '+') || ' ' || g.annual_cap, ', ' order by g.position)
     from public.card_cap_groups g where g.card_id = c.id) as caps
from public.cards c
where c.active
order by c.checked_on, c.issuer, c.id;
