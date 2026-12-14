-- Totals for the daily update: checks run and answers to "Was this useful?",
-- per tool, over the last 7 days. Read-only.
select
  tool,
  count(*) filter (where event = 'result') as checks_counted,
  count(*) filter (where event = 'useful') as useful,
  count(*) filter (where event = 'not_useful') as not_useful
from public.check_counts
where day >= current_date - 6
group by tool
order by tool;
