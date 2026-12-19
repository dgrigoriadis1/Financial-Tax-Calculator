/**
 * Tax slip checklist (Dimitri's pick, Dec 19, 2026): from the profile, which
 * slips to expect for a tax year and by when they're due. Read Dec 19, 2026:
 * - CRA, "File information returns electronically": T4, T5 and T4FHSA are due
 *   by the last day of February after the year; on a Saturday or Sunday, the
 *   next business day.
 * - CRA T3 Trust Guide: T3 slips go out no later than 90 days after the
 *   trust's year end (March 31 for a December 31 year end).
 * - Revenu Québec, "Filing RL Slips and the RL-1 Summary": RL slips by the
 *   last day of February.
 * - RRSP contribution receipts come from each institution; Anna has no
 *   official date for them, so it gives none.
 */
import type { Profile } from "../profile/schema";

export type SlipId = "t4" | "rl1" | "t5" | "t3" | "t4fhsa" | "rrspReceipt";

export interface ExpectedSlip {
  id: SlipId;
  /** YYYY-MM-DD it's due to reach you, or null when there's no official date. */
  dueOn: string | null;
  /** Where the date comes from; null when there's no date. */
  sourceUrl: string | null;
}

export const SLIP_SOURCES = {
  cra: "https://www.canada.ca/en/revenue-agency/services/e-services/filing-information-returns-electronically-t4-t5-other-types-returns-overview/filing-information-returns-electronically-t4-t5-other-types-returns-what-you-should-know-before.html",
  t3: "https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4013/t3-trust-guide.html",
  rq: "https://www.revenuquebec.ca/en/businesses/source-deductions-and-employer-contributions/filing-rl-slips-and-the-rl-1-summary-general-information/",
};
export const SLIPS_CHECKED_ON = "2026-12-19";

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** The last day of February of `year`, moved to Monday when it falls on a weekend. */
export function lastDayOfFebruaryOrNext(year: number): string {
  const d = new Date(Date.UTC(year, 2, 0)); // day 0 of March
  const day = d.getUTCDay();
  if (day === 6) d.setUTCDate(d.getUTCDate() + 2);
  if (day === 0) d.setUTCDate(d.getUTCDate() + 1);
  return iso(d);
}

/** 90 days after December 31 of `taxYear`. */
export function t3Due(taxYear: number): string {
  const d = new Date(Date.UTC(taxYear, 11, 31));
  d.setUTCDate(d.getUTCDate() + 90);
  return iso(d);
}

type SlipInputs = Pick<Profile, "province" | "income" | "rrsp" | "fhsaRoom" | "assets" | "idleCash">;

/** The slips this profile points to for `taxYear`, in the order they're due. */
export function expectedSlips(p: SlipInputs, taxYear: number): ExpectedSlip[] {
  const feb = lastDayOfFebruaryOrNext(taxYear + 1);
  const has = (kind: string) => p.assets.some((a) => a.kind === kind && a.value > 0);
  const out: ExpectedSlip[] = [];
  if (p.income > 0) {
    out.push({ id: "t4", dueOn: feb, sourceUrl: SLIP_SOURCES.cra });
    if (p.province === "QC") out.push({ id: "rl1", dueOn: `${taxYear + 1}-02-${new Date(Date.UTC(taxYear + 1, 2, 0)).getUTCDate()}`, sourceUrl: SLIP_SOURCES.rq });
  }
  if (has("savings") || has("nonRegistered") || p.idleCash.savingsRate > 0) out.push({ id: "t5", dueOn: feb, sourceUrl: SLIP_SOURCES.cra });
  if (p.fhsaRoom > 0 || has("fhsa")) out.push({ id: "t4fhsa", dueOn: feb, sourceUrl: SLIP_SOURCES.cra });
  if (has("nonRegistered")) out.push({ id: "t3", dueOn: t3Due(taxYear), sourceUrl: SLIP_SOURCES.t3 });
  if (p.rrsp > 0) out.push({ id: "rrspReceipt", dueOn: null, sourceUrl: null });
  return out;
}
