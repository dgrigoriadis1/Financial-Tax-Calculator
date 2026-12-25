/**
 * A typical yearly home insurance figure for Try a new place: the starting value of the insurance
 * line, which the person changes to their own quote. Pure data, no React.
 *
 * Source: Statistics Canada, Survey of Household Spending, reference year 2023 (released
 * Sep 18, 2026), table 11-10-0225-01 "Household spending by household tenure", average expenditure
 * per household, Canada, read Dec 25, 2026:
 * https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1110022501
 * - Homeowners' insurance premiums: owner with a mortgage $1,595 a year, owner without a mortgage $1,436.
 * - Tenants' insurance premiums: renter $295 a year.
 * The table has no provinces. Table 11-10-0222-01 has them, but averages over every household,
 * renters included, so it isn't a premium per owner and isn't used here.
 */
export const INSURANCE_CHECKED_ON = "2026-12-25";

export const HOME_INSURANCE = {
  sourceUrl: "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1110022501",
  table: "11-10-0225-01",
  referenceYear: 2023,
  released: "2026-09-18",
  checkedOn: INSURANCE_CHECKED_ON,
  /** Average premiums a year per household, Canada, by tenure. */
  yearly: { ownerWithMortgage: 1_595, ownerNoMortgage: 1_436, renter: 295 },
} as const;

export type InsuranceTenure = keyof typeof HOME_INSURANCE.yearly;

/** A twelfth of the yearly average, to whole dollars. */
export const monthlyAverage = (tenure: InsuranceTenure): number => Math.round(HOME_INSURANCE.yearly[tenure] / 12);
