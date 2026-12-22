/**
 * One money format for every figure (design hand-off, Dec 21, 2026: "a figure shows the same
 * value and format on every page"): Canadian dollars, whole dollars, in the page's language.
 */
import type { Locale } from "../i18n/dictionaries";

export const numberLocale = (locale: Locale) => (locale === "fr" ? "fr-CA" : "en-CA");

export const formatMoney = (n: number, locale: Locale, opts: { signed?: boolean } = {}) =>
  new Intl.NumberFormat(numberLocale(locale), { style: "currency", currency: "CAD", maximumFractionDigits: 0, ...(opts.signed ? { signDisplay: "exceptZero" as const } : {}) }).format(n);

/** A day like "Dec 20, 2026" or "20 déc. 2026", for "updated <when>". Reads YYYY-MM-DD or an ISO time. */
export const formatDay = (at: string, locale: Locale) => {
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(at) ? `${at}T00:00:00Z` : at);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(numberLocale(locale), { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(d);
};

/** A month like "December 2027" or "décembre 2027", from YYYY-MM. */
export const formatMonth = (month: string, locale: Locale) =>
  new Intl.DateTimeFormat(numberLocale(locale), { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));

/** The largest amount any field keeps: the profile's own limit (lib/profile/schema.ts). */
export const MAX_TYPED_AMOUNT = 100_000_000;

/**
 * A number typed in a plain number field: anything that isn't a positive number is 0, and a huge
 * one (50 pasted digits, "1e50") is held at MAX_TYPED_AMOUNT, so no figure or layout ever gets a
 * number past what the profile keeps (docs/RESILIENCE.md case 13).
 */
export function typedAmount(raw: string, max = MAX_TYPED_AMOUNT): number {
  const v = Number(String(raw ?? "").trim());
  return Number.isFinite(v) && v > 0 ? Math.min(v, max) : 0;
}

/**
 * A money field as the person types (first run, onboarding rule 4: "money in a text field with
 * the number keypad and formatting as they type"). Keeps the digits and one decimal mark, at most
 * two decimals, and groups the dollars the page's way: "70,000.5" in English, "70 000,5" in
 * French (French takes either mark as the decimal one). Anything else typed is dropped.
 */
export function typedMoney(raw: string, locale: Locale): { text: string; value: number; capped?: true } {
  const marks = locale === "fr" ? /[.,]/ : /\./;
  const cleaned = raw.replace(locale === "fr" ? /[^\d.,]/g : /[^\d.]/g, "");
  const at = cleaned.search(marks);
  const digits = (at < 0 ? cleaned : cleaned.slice(0, at)).replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  // Past the largest amount Anna keeps, the field holds that amount and says so (docs/RESILIENCE.md case 13).
  const capped = digits.length > 9 || Number(digits) > MAX_TYPED_AMOUNT;
  const whole = capped ? String(MAX_TYPED_AMOUNT) : digits;
  const cents = at < 0 ? null : cleaned.slice(at + 1).replace(/\D/g, "").slice(0, 2);
  const grouped = whole === "" ? (cents === null ? "" : "0") : new Intl.NumberFormat(numberLocale(locale), { maximumFractionDigits: 0, useGrouping: true }).format(Number(whole));
  const text = cents === null || capped ? grouped : `${grouped}${locale === "fr" ? "," : "."}${cents}`;
  const value = Math.min(Number(`${whole || "0"}.${cents || "0"}`), MAX_TYPED_AMOUNT);
  const out = { text, value: Number.isFinite(value) && value > 0 ? value : 0 };
  return capped ? { ...out, capped: true } : out;
}

/** How a saved amount shows in a money field: grouped, with cents only when there are some. */
export function moneyText(value: number, locale: Locale): string {
  if (!Number.isFinite(value) || value <= 0) return "";
  return new Intl.NumberFormat(numberLocale(locale), { maximumFractionDigits: 2, useGrouping: true }).format(value);
}

/** An amount that may have cents, like a weekly set-aside of $2.50: cents only when there are some. */
export const formatMoneyCents = (n: number, locale: Locale) =>
  new Intl.NumberFormat(numberLocale(locale), { style: "currency", currency: "CAD", minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n);

/** A count with at most one decimal, like 2.5 months. */
export const formatOneDecimal = (n: number, locale: Locale) => new Intl.NumberFormat(numberLocale(locale), { maximumFractionDigits: 1 }).format(n);
