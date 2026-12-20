/**
 * When to start CPP and OAS (strategy plan 5.4, item 7: CPP/OAS timing).
 * Compares start ages by the monthly amount and by the total received up to
 * an age the person picks, in today's dollars and before tax. Nothing here
 * is advice; health, other income and a partner's plans all matter.
 *
 * Figures, read Dec 20, 2026:
 * - CPP: start from 60 to 70. Before 65 the pension drops 0.6% a month (36%
 *   at 60); after 65 it rises 0.7% a month (42% at 70). Canada.ca "When to
 *   start your retirement pension" (modified 2026-10-02). Maximum at 65 in
 *   January 2026: $1,507.65 a month; average at 65 (July 2026): $858.34
 *   (Canada.ca "How much you could receive").
 * - OAS: from 65, or later up to 70 at +0.6% a month (36% at 70), Canada.ca
 *   OAS "When to start" page. October to December 2026 maximum $762.50 a
 *   month at 65 to 74 and $838.75 from 75 (10% more), Canada.ca OAS payment
 *   amounts (modified 2026-11-23). A partial pension is years in Canada
 *   after 18 divided by 40, with at least 10 years needed (OAS "How much you
 *   could receive", modified 2026-10-13).
 * - OAS recovery tax: 15% of net income above $93,454 (2025 income, paid
 *   July 2026 to June 2027), up to the whole pension (Canada.ca OAS recovery
 *   tax, modified 2026-09-29).
 * - Québec residents get the Québec Pension Plan, with its own start ages
 *   and rates, so Anna points them to Retraite Québec instead.
 */

export const PENSIONS_CHECKED_ON = "2026-12-20";

export const CPP = {
  earliest: 60,
  standard: 65,
  latest: 70,
  earlyPerMonth: 0.006,
  latePerMonth: 0.007,
  max65: 1507.65,
  average65: 858.34,
  source: "https://www.canada.ca/en/services/benefits/publicpensions/cpp/when-start.html",
  amountSource: "https://www.canada.ca/en/services/benefits/publicpensions/cpp/amount.html",
};

export const OAS = {
  earliest: 65,
  latest: 70,
  latePerMonth: 0.006,
  max65to74: 762.5,
  over75Boost: 0.1,
  fullYears: 40,
  minYears: 10,
  recoveryFrom: 93454,
  recoveryRate: 0.15,
  source: "https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/when-start.html",
  amountSource: "https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/payments.html",
  recoverySource: "https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/recovery-tax.html",
};

export const QPP_SOURCE = "https://www.retraitequebec.gouv.qc.ca/en/retraite/rrq/Pages/rrq.aspx";

const round2 = (n: number) => Math.round(n * 100) / 100;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const nonNeg = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** How a CPP pension changes with the start age: 0.64 at 60, 1 at 65, 1.42 at 70. */
export function cppFactor(startAge: number): number {
  const age = clamp(startAge, CPP.earliest, CPP.latest);
  const months = Math.round((age - CPP.standard) * 12);
  return months < 0 ? 1 + CPP.earlyPerMonth * months : 1 + CPP.latePerMonth * months;
}

/** Monthly CPP when started at startAge, from the amount the person's statement shows at 65. */
export function cppMonthly(at65: number, startAge: number): number {
  return round2(nonNeg(at65) * cppFactor(startAge));
}

/** How OAS changes with the start age: 1 at 65, 1.36 at 70. */
export function oasFactor(startAge: number): number {
  const age = clamp(startAge, OAS.earliest, OAS.latest);
  return 1 + OAS.latePerMonth * Math.round((age - OAS.earliest) * 12);
}

/** Share of the full OAS pension from years lived in Canada after 18: 0 under 10 years, full at 40. */
export function oasShare(yearsInCanada: number): number {
  const y = Math.floor(nonNeg(yearsInCanada));
  if (y < OAS.minYears) return 0;
  return Math.min(y, OAS.fullYears) / OAS.fullYears;
}

/** Monthly OAS at a given age when started at startAge (10% more from 75). */
export function oasMonthly(startAge: number, yearsInCanada: number, atAge = startAge): number {
  if (atAge < clamp(startAge, OAS.earliest, OAS.latest)) return 0;
  const boost = atAge >= 75 ? 1 + OAS.over75Boost : 1;
  return round2(OAS.max65to74 * oasShare(yearsInCanada) * oasFactor(startAge) * boost);
}

/** Yearly OAS recovery tax on a yearly pension: 15% of net income above the threshold, up to the pension. */
export function oasRecovery(netIncome: number, oasYearly: number): number {
  return round2(Math.min(nonNeg(oasYearly), OAS.recoveryRate * Math.max(0, nonNeg(netIncome) - OAS.recoveryFrom)));
}

/** Total CPP received from startAge up to (not including) untilAge. */
export function cppTotal(at65: number, startAge: number, untilAge: number): number {
  const months = Math.max(0, Math.round((untilAge - startAge) * 12));
  return round2(cppMonthly(at65, startAge) * months);
}

/**
 * Total OAS received from startAge up to untilAge, after the recovery tax at
 * the given yearly net income (OAS itself counts toward that income).
 */
export function oasTotal(startAge: number, yearsInCanada: number, untilAge: number, otherIncome = 0): number {
  const start = clamp(startAge, OAS.earliest, OAS.latest);
  let total = 0;
  for (let m = 0; m < Math.round((untilAge - start) * 12); m++) {
    const age = start + m / 12;
    const monthly = oasMonthly(start, yearsInCanada, age);
    const net = monthly - oasRecovery(nonNeg(otherIncome) + monthly * 12, monthly * 12) / 12;
    total += net;
  }
  return round2(Math.max(0, total));
}

/** The age (in whole years, up to 100) at which starting later has paid back as much as starting earlier; null if never. */
export function breakEven(total: (start: number, until: number) => number, earlier: number, later: number): number | null {
  for (let age = later; age <= 100; age++) {
    if (total(later, age) >= total(earlier, age)) return age;
  }
  return null;
}

export interface TimingRow {
  startAge: number;
  cppMonthly: number;
  oasMonthly: number;
  total: number;
}

export interface TimingInputs {
  cppAt65: number;
  yearsInCanada: number;
  /** Other yearly net income in retirement, for the OAS recovery tax. */
  otherIncome: number;
  /** Totals count up to this age. */
  untilAge: number;
}

/** One row per start age, 60 to 70: CPP from that age and OAS from that age or 65, whichever is later. */
export function timingTable(raw: TimingInputs): { rows: TimingRow[]; best: number } {
  const until = clamp(Math.floor(nonNeg(raw.untilAge)) || 90, 71, 105);
  const rows: TimingRow[] = [];
  for (let start = CPP.earliest; start <= CPP.latest; start++) {
    const oasStart = Math.max(start, OAS.earliest);
    const cpp = cppTotal(raw.cppAt65, start, until);
    const oas = oasTotal(oasStart, raw.yearsInCanada, until, raw.otherIncome + cppMonthly(raw.cppAt65, start) * 12);
    rows.push({ startAge: start, cppMonthly: cppMonthly(raw.cppAt65, start), oasMonthly: oasMonthly(oasStart, raw.yearsInCanada), total: round2(cpp + oas) });
  }
  const best = rows.reduce((a, b) => (b.total > a.total ? b : a)).startAge;
  return { rows, best };
}
