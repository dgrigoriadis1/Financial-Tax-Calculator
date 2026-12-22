/**
 * The rainy day fund's settings in the shared profile (idea 42; see lib/rainy/engine.ts for the
 * calculation and its sources). Cleaned on read, field by field, so profiles saved before the fund
 * existed load with the default.
 */
import { z } from "zod";
import type { SpendCategory } from "../cards/engine";
import { cleanText } from "../security/text";

export const RAINY_SOURCES = {
  fcac: "https://www.canada.ca/en/financial-consumer-agency/services/savings-investments/setting-up-emergency-funds.html",
  fcacFr: "https://www.canada.ca/fr/agence-consommation-matiere-financiere/services/epargnes-investissements/etablir-fonds-durgence.html",
  /** When the team read the page. */
  checkedOn: "2026-12-22",
  /** "Date modified" on the page when it was read. */
  pageModified: "2026-11-24",
} as const;

/** FCAC: "3 to 6 months of your regular expenses ... 3 to 6 months of income". */
export const FCAC_MONTHS = { low: 3, high: 6 } as const;
/** FCAC's smallest weekly example: $5 a week, $260 after a year. */
export const FCAC_WEEKLY = 5;
export const WEEKS_PER_YEAR = 52;

/**
 * How the person sets the target:
 * - "months": a number of months of their costs (FCAC's way, the default);
 * - "expenses": a share of a year of their costs;
 * - "income": a share of a year of their take-home pay (FCAC's other way);
 * - "amount": a set amount they choose (design hand-off step 13);
 * - "costs": only the specific costs they list.
 * Listed costs are added on top of every way, so a known big bill can sit beside the months.
 */
export const RAINY_METHODS = ["months", "expenses", "income", "amount", "costs"] as const;
export type RainyMethod = (typeof RAINY_METHODS)[number];
/** Which costs a month counts: all regular and everyday costs (FCAC's "regular expenses") or only essential ones. */
export const RAINY_BASES = ["all", "essential"] as const;
export type RainyBase = (typeof RAINY_BASES)[number];

/** Everyday spending that counts as essential (needs, on FCAC's page), beside every regular cost in the budget. */
export const ESSENTIAL_SPEND: SpendCategory[] = ["grocery", "gas", "transit", "pharmacy", "utilities"];

export interface RainyCost {
  id: string;
  name: string;
  amount: number;
  /** The month it's expected, YYYY-MM. */
  date: string;
}

export interface RainyDay {
  method: RainyMethod;
  /** Months of costs, for "months". */
  months: number;
  base: RainyBase;
  /** Percent of a year, for "expenses" and "income". */
  pct: number;
  /** A weekly set-aside to show what it adds over a year. */
  weekly: number;
  costs: RainyCost[];
  /** The set amount, for "amount". */
  amount: number;
  /**
   * Where the fund sits (design hand-off step 13, optional): the name of an account in the profile's
   * net worth list, so the saved figure follows that account. "" when not linked.
   */
  heldIn: string;
}

export const MAX_MONTHS = 24;
export const MAX_COSTS = 12;
const MAX_AMOUNT = 100_000_000;

/**
 * Starts at the low end of FCAC's range: 3 months, and for the shares 25% of a year (3 of 12 months),
 * with FCAC's $5 a week example. The person changes any of it; the page says it's their choice.
 */
export const EMPTY_RAINY: RainyDay = {
  method: "months",
  months: FCAC_MONTHS.low,
  base: "all",
  pct: Math.round((FCAC_MONTHS.low / 12) * 100),
  weekly: FCAC_WEEKLY,
  costs: [],
  amount: 0,
  heldIn: "",
};

const amount = z.coerce.number().catch(0).transform((n) => (Number.isFinite(n) && n > 0 ? Math.min(Math.round(n * 100) / 100, MAX_AMOUNT) : 0));

const costSchema = z.object({
  id: z.string().regex(/^[a-z0-9]{1,16}$/),
  name: z.unknown().transform((s) => cleanText(s, 60)),
  amount,
  date: z.string().regex(/^(20\d{2})-(0[1-9]|1[0-2])$/),
});

const rainySchema = z.object({
  method: z.enum(RAINY_METHODS).catch(EMPTY_RAINY.method),
  months: z.coerce.number().catch(EMPTY_RAINY.months).transform((n) => (Number.isFinite(n) ? Math.min(MAX_MONTHS, Math.max(1, Math.round(n))) : EMPTY_RAINY.months)),
  base: z.enum(RAINY_BASES).catch(EMPTY_RAINY.base),
  pct: z.coerce.number().catch(EMPTY_RAINY.pct).transform((n) => (Number.isFinite(n) ? Math.min(200, Math.max(1, Math.round(n))) : EMPTY_RAINY.pct)),
  weekly: z.coerce.number().catch(EMPTY_RAINY.weekly).transform((n) => (Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n * 100) / 100, 10_000) : EMPTY_RAINY.weekly)),
  costs: z.unknown().transform(parseCosts),
  amount,
  heldIn: z.unknown().transform((s) => cleanText(s, 40)),
});

function parseCosts(raw: unknown): RainyCost[] {
  if (!Array.isArray(raw)) return [];
  const out: RainyCost[] = [];
  for (const item of raw) {
    const r = costSchema.safeParse(item);
    if (r.success) out.push(r.data);
    if (out.length >= MAX_COSTS) break;
  }
  return out;
}

/** Reads the stored settings: anything missing or broken falls back to the default, field by field. */
export function parseRainy(raw: unknown): RainyDay {
  if (raw === null || typeof raw !== "object") return { ...EMPTY_RAINY, costs: [] };
  const r = rainySchema.safeParse({ ...EMPTY_RAINY, ...(raw as object) });
  return r.success ? r.data : { ...EMPTY_RAINY, costs: [] };
}

/** True once the person has changed anything from the default. */
export const hasRainy = (r: RainyDay): boolean => JSON.stringify(r) !== JSON.stringify(EMPTY_RAINY);
