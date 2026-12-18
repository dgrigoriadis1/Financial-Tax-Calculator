-- Travel points as a range (Dimitri, Dec 18, 2026: "Show the range").
-- Fixed-value programs keep one value (cents_per_point_high stays null).
-- Travel programs get a high value for people who use points on flights; the
-- optimizer uses cents_per_point unless the person picks flights.
-- Additive and nullable: no existing row or policy changes. reward_programs
-- keeps its row-level security and public read-only policy.

alter table public.reward_programs
  add column cents_per_point_high numeric(6, 3)
  check (cents_per_point_high is null or cents_per_point_high >= cents_per_point);

comment on column public.reward_programs.cents_per_point_high is
  'Value per point when redeemed for flights (travel programs only); null for fixed-value programs. Source in value_basis.';
