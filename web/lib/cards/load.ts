import "server-only";
import { createClient } from "@/lib/supabase/server";
import { SPEND_CATEGORIES, feeOn, isStale, offerCounts, type Card, type PerkCondition, type SpendCategory } from "./engine";

type Row = {
  id: string;
  issuer: string;
  name: string;
  kind: "points" | "cashback";
  annual_fee: number;
  income_personal: number | null;
  fx_fee_pct: number;
  welcome_points: number | null;
  welcome_cashback: number | null;
  welcome_min_spend: number | null;
  welcome_months: number | null;
  welcome_ends_on: string | null;
  first_year_fee_waived: boolean | null;
  next_annual_fee: number | null;
  next_fee_from: string | null;
  apply_url: string | null;
  choice_count: number | null;
  choice_rate: number | null;
  choice_categories: string[] | null;
  source_url: string;
  checked_on: string;
  reward_programs: { cents_per_point: number; cents_per_point_high: number | null; name: string } | null;
  card_earn_rates: { category: string; rate: number; monthly_cap: number | null }[];
  card_perks: { label_en: string; label_fr: string; est_value: number; condition: string }[];
  card_cap_groups: { categories: string[]; annual_cap: number; position: number }[];
};

/** Pauses between tries while the database wakes up. */
const RETRY_WAITS_MS = [1500, 4000];

export type LoadedCard = Card & { programName: string | null; applyUrl: string | null; welcomeEndsOn: string | null };

/** Active cards with their earn rates, perks and program value, read from Supabase. Empty when accounts are off. */
export async function loadCards(locale: "en" | "fr"): Promise<LoadedCard[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const query = () =>
    supabase
      .from("cards")
      .select(
        "id, issuer, name, kind, annual_fee, income_personal, fx_fee_pct, welcome_points, welcome_cashback, welcome_min_spend, welcome_months, welcome_ends_on, first_year_fee_waived, next_annual_fee, next_fee_from, apply_url, choice_count, choice_rate, choice_categories, source_url, checked_on, reward_programs(cents_per_point, cents_per_point_high, name), card_earn_rates(category, rate, monthly_cap), card_perks(label_en, label_fr, est_value, condition), card_cap_groups(categories, annual_cap, position)",
      )
      .eq("active", true)
      .order("issuer");
  // The free database sleeps when nobody has used it for a while; the first
  // request can fail while it wakes, so try again twice before giving up.
  let { data, error } = await query();
  for (const wait of RETRY_WAITS_MS) {
    if (!error && data) break;
    await new Promise((r) => setTimeout(r, wait));
    ({ data, error } = await query());
  }
  if (error || !data) return [];
  const now = new Date();
  return (data as unknown as Row[]).map((r) => {
    const earn: Card["earn"] = {};
    for (const e of r.card_earn_rates) {
      if ((SPEND_CATEGORIES as readonly string[]).includes(e.category)) {
        earn[e.category as SpendCategory] = { rate: Number(e.rate), monthlyCap: e.monthly_cap == null ? null : Number(e.monthly_cap) };
      }
    }
    // An offer past its end date, or with no end date and not rechecked in 30 days, is not counted.
    const offerLive = offerCounts(r.welcome_ends_on, r.checked_on, now);
    // An announced fee change counts from its start day (Toronto's date, where Anna's people are).
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(now);
    const fee = feeOn(Number(r.annual_fee), { amount: r.next_annual_fee == null ? null : Number(r.next_annual_fee), from: r.next_fee_from }, today);
    return {
      id: r.id,
      issuer: r.issuer,
      name: r.name,
      kind: r.kind,
      annualFee: fee.fee,
      nextFee: fee.upcoming,
      incomePersonal: r.income_personal == null ? null : Number(r.income_personal),
      fxFeePct: Number(r.fx_fee_pct),
      centsPerPoint: r.reward_programs ? Number(r.reward_programs.cents_per_point) : null,
      centsPerPointHigh: r.reward_programs?.cents_per_point_high != null ? Number(r.reward_programs.cents_per_point_high) : null,
      programName: r.reward_programs?.name ?? null,
      earn,
      welcomePoints: offerLive ? r.welcome_points : null,
      welcomeCashback: offerLive && r.welcome_cashback != null ? Number(r.welcome_cashback) : null,
      welcomeMinSpend: r.welcome_min_spend == null ? null : Number(r.welcome_min_spend),
      welcomeMonths: r.welcome_months,
      firstYearFeeWaived: offerLive ? Boolean(r.first_year_fee_waived) : false,
      welcomeEndsOn: r.welcome_ends_on,
      perks: r.card_perks.map((p) => ({
        label: locale === "fr" ? p.label_fr : p.label_en,
        estValue: Number(p.est_value),
        condition: p.condition as PerkCondition,
      })),
      capGroups: [...(r.card_cap_groups ?? [])]
        .sort((a, b) => a.position - b.position)
        .map((g) => ({
          categories: g.categories.filter((c): c is SpendCategory => (SPEND_CATEGORIES as readonly string[]).includes(c)),
          annualCap: Number(g.annual_cap),
        })),
      chosenCategories:
        r.choice_count && r.choice_rate != null && r.choice_categories
          ? {
              count: r.choice_count,
              rate: Number(r.choice_rate),
              eligible: r.choice_categories.filter((c): c is SpendCategory =>
                (SPEND_CATEGORIES as readonly string[]).includes(c),
              ),
            }
          : null,
      applyUrl: r.apply_url,
      sourceUrl: r.source_url,
      checkedOn: r.checked_on,
      stale: isStale(r.checked_on, now),
    };
  });
}
