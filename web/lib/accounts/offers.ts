/**
 * New-client offers from banks and institutions (idea 56, Dec 25, 2026):
 * chequing sign-up bonuses, savings rate boosts, card welcome boosts,
 * brokerage and transfer bonuses, bundled offers. Pure functions, no React,
 * no network. The rows live in Supabase (public.bank_offers) and come from
 * each institution's own terms page, with the link and the day it was read
 * (docs/DATA-REFRESH.md, monthly sweep). Facts only: Anna shows what an offer
 * gives and when it ends, never whether to take it.
 */

import { BANK_IDS, type BankId } from "./banks";

export const OFFER_KINDS = ["chequing", "savings", "card", "brokerage", "transfer", "bundle"] as const;
export type OfferKind = (typeof OFFER_KINDS)[number];
export type CapBasis = "purchases" | "deposits" | "bonus";

export interface BankOffer {
  id: string;
  institution: BankId;
  kind: OfferKind;
  /** Title, what you get and who it is for, in the page's language. */
  title: string;
  gets: string;
  eligibility: string;
  cap: number | null;
  capBasis: CapBasis | null;
  lengthDays: number | null;
  /** First and last day a new client can join (YYYY-MM-DD); null when the terms don't say. */
  startsOn: string | null;
  endsOn: string | null;
  termsUrl: string;
  checkedOn: string;
}

/**
 * An offer with no end date stays shown only while it was read in the last
 * 40 days: one monthly sweep plus a margin. Past that it is hidden until the
 * data steward reads the terms page again.
 */
export const OFFER_UNDATED_FRESH_DAYS = 40;

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const dayNumber = (iso: string): number | null => {
  const m = ISO.exec(iso);
  return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000 : null;
};

/** Today's date in Toronto (YYYY-MM-DD), where Anna's people are. */
export const torontoToday = (now: Date = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/** True when a new client can join the offer on `today` (YYYY-MM-DD). */
export function offerOpen(o: Pick<BankOffer, "startsOn" | "endsOn" | "checkedOn">, today: string): boolean {
  if (!ISO.test(today)) return false;
  if (o.startsOn && today < o.startsOn) return false;
  if (o.endsOn) return today <= o.endsOn;
  const read = dayNumber(o.checkedOn);
  const now = dayNumber(today);
  return read !== null && now !== null && now - read <= OFFER_UNDATED_FRESH_DAYS;
}

/** The offers open on `today`, by institution (Anna's bank order), then soonest end first. */
export function activeOffers(offers: readonly BankOffer[], today: string): BankOffer[] {
  const order = (b: BankId) => BANK_IDS.indexOf(b);
  return offers
    .filter((o) => offerOpen(o, today))
    .sort((a, b) => order(a.institution) - order(b.institution) || (a.endsOn ?? "9999").localeCompare(b.endsOn ?? "9999") || a.id.localeCompare(b.id));
}

/** One institution's offers, in the order given. */
export const offersFor = (offers: readonly BankOffer[], bank: BankId | ""): BankOffer[] => offers.filter((o) => o.institution === bank);

/** Offers from institutions the person doesn't hold an account at yet. */
export const offersElsewhere = (offers: readonly BankOffer[], held: readonly (BankId | "")[]): BankOffer[] =>
  offers.filter((o) => !held.includes(o.institution));

/** Offers of the given kinds, for the pages where opening that kind of account comes up. */
export const offersOfKind = (offers: readonly BankOffer[], kinds: readonly OfferKind[]): BankOffer[] => offers.filter((o) => kinds.includes(o.kind));

/** A row of public.bank_offers as Supabase returns it. */
export type OfferRow = {
  id: string;
  institution: string;
  kind: string;
  title_en: string;
  title_fr: string;
  gets_en: string;
  gets_fr: string;
  eligibility_en: string;
  eligibility_fr: string;
  cap: number | string | null;
  cap_basis: string | null;
  length_days: number | null;
  starts_on: string | null;
  ends_on: string | null;
  terms_url: string;
  checked_on: string;
};

/** A database row in the page's language; null when it names an institution, kind or link Anna doesn't know. */
export function fromRow(r: OfferRow, locale: "en" | "fr"): BankOffer | null {
  if (!(BANK_IDS as readonly string[]).includes(r.institution)) return null;
  if (!(OFFER_KINDS as readonly string[]).includes(r.kind)) return null;
  if (!/^https:\/\//.test(r.terms_url) || !ISO.test(r.checked_on)) return null;
  const capBasis = r.cap_basis === "purchases" || r.cap_basis === "deposits" || r.cap_basis === "bonus" ? r.cap_basis : null;
  const cap = r.cap == null || capBasis === null ? null : Number(r.cap);
  return {
    id: r.id,
    institution: r.institution as BankId,
    kind: r.kind as OfferKind,
    title: locale === "fr" ? r.title_fr : r.title_en,
    gets: locale === "fr" ? r.gets_fr : r.gets_en,
    eligibility: locale === "fr" ? r.eligibility_fr : r.eligibility_en,
    cap: cap !== null && Number.isFinite(cap) ? cap : null,
    capBasis: cap !== null && Number.isFinite(cap) ? capBasis : null,
    lengthDays: r.length_days,
    startsOn: r.starts_on,
    endsOn: r.ends_on,
    termsUrl: r.terms_url,
    checkedOn: r.checked_on,
  };
}

