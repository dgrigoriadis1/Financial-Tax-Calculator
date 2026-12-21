/**
 * The tax calculator's inputs, read from the shared profile. Province, employment
 * income and RRSP are the profile's own top-level figures; everything else from
 * slips and receipts is in `taxReturn`. Investment income left at 0 there falls
 * back to what the net worth accounts say they earn, so it's never typed twice.
 */
import type { TaxInputs } from "../tax/engine";
import { incomeTotals } from "../networth/income";
import type { Profile, TaxReturn } from "./schema";

export function taxInputsFrom(p: Profile): TaxInputs {
  const r = p.taxReturn;
  const invest = incomeTotals(p.assets);
  return {
    ...r,
    province: p.province,
    employment: p.income,
    rrsp: p.rrsp,
    interest: r.interest || invest.interest,
    eligDiv: r.eligDiv || invest.eligDiv,
    nonEligDiv: r.nonEligDiv || invest.nonEligDiv,
  };
}

type NumericKey = keyof Omit<TaxInputs, "province" | "provCredits" | "year">;

/** The profile change for one typed figure: income and RRSP go to the top level, the rest to `taxReturn`. */
export function taxFigureChange(p: Profile, key: NumericKey, value: number): Partial<Profile> {
  if (key === "employment") return { income: value };
  if (key === "rrsp") return { rrsp: value };
  return { taxReturn: { ...p.taxReturn, [key]: value } as TaxReturn };
}
