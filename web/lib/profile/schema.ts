/**
 * The shared profile: what you tell Anna once, so every tool can read it.
 * One change (a raise, new spending) carries into every tool. See docs/MVP.md.
 * Kept in this browser, and in the account for signed-in users (own row only, RLS).
 */
import { z } from "zod";
import { SPEND_CATEGORIES, type MonthlySpend, type TravelHabit } from "../cards/engine";
import { PROVINCE_CODES, type ProvinceCode } from "../tax/provinces";
import { EMPTY_BUDGET, hasBudget, parseBudget, type Budget } from "../budget/schema";

export const PROFILE_STORAGE_KEY = "anna_profile_v1";

export interface Profile {
  province: ProvinceCode;
  /** Yearly employment income before tax. */
  income: number;
  /** What you plan to put in your RRSP this year. */
  rrsp: number;
  /** Monthly spending by category. */
  spend: MonthlySpend;
  /** Card id from Anna's list, "none" for no rewards, "other" for one Anna doesn't have yet. */
  currentCard: string;
  travel: TravelHabit;
  /** RRSP deduction limit from the latest notice of assessment. */
  rrspRoom: number;
  /** TFSA contribution room, from CRA My Account. */
  tfsaRoom: number;
  /** FHSA participation room this year. */
  fhsaRoom: number;
  /** The living budget: pay schedule, regular costs, planned expenses and changes. */
  budget: Budget;
}

export const EMPTY_PROFILE: Profile = {
  province: "QC",
  income: 0,
  rrsp: 0,
  spend: {},
  currentCard: "none",
  travel: "sometimes",
  rrspRoom: 0,
  tfsaRoom: 0,
  fhsaRoom: 0,
  budget: EMPTY_BUDGET,
};

const MAX_AMOUNT = 100_000_000;
const amount = z.coerce.number().catch(0).transform((n) => (Number.isFinite(n) && n > 0 ? Math.min(n, MAX_AMOUNT) : 0));

const spendSchema = z
  .record(z.string(), z.unknown())
  .catch({})
  .transform((raw) => {
    const out: MonthlySpend = {};
    for (const c of SPEND_CATEGORIES) {
      const v = amount.parse(raw[c]);
      if (v > 0) out[c] = v;
    }
    return out;
  });

const profileSchema = z.object({
  province: z.enum(PROVINCE_CODES as [ProvinceCode, ...ProvinceCode[]]).catch(EMPTY_PROFILE.province),
  income: amount,
  rrsp: amount,
  spend: spendSchema,
  currentCard: z.string().regex(/^[a-z0-9-]{1,60}$/).catch(EMPTY_PROFILE.currentCard),
  travel: z.enum(["no", "sometimes", "often"]).catch(EMPTY_PROFILE.travel),
  rrspRoom: amount,
  tfsaRoom: amount,
  fhsaRoom: amount,
  budget: z.unknown().transform(parseBudget),
});

/** Reads a stored profile safely: anything missing or malformed falls back to the empty value. */
export function parseProfile(raw: unknown): Profile {
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return EMPTY_PROFILE;
    }
  }
  if (!raw || typeof raw !== "object") return EMPTY_PROFILE;
  const result = profileSchema.safeParse({ ...EMPTY_PROFILE, ...(raw as object) });
  return result.success ? result.data : EMPTY_PROFILE;
}

/** True once there's anything worth showing back to the user. */
export function hasDetails(p: Profile): boolean {
  return p.income > 0 || p.rrsp > 0 || Object.keys(p.spend).length > 0 || p.currentCard !== "none" || p.rrspRoom > 0 || p.tfsaRoom > 0 || p.fhsaRoom > 0 || hasBudget(p.budget);
}
