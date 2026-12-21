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
