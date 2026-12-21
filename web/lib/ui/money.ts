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

/**
 * A money field as the person types (first run, onboarding rule 4: "money in a text field with
 * the number keypad and formatting as they type"). Keeps the digits and one decimal mark, at most
 * two decimals, and groups the dollars the page's way: "70,000.5" in English, "70 000,5" in
 * French (French takes either mark as the decimal one). Anything else typed is dropped.
 */
export function typedMoney(raw: string, locale: Locale): { text: string; value: number } {
  const marks = locale === "fr" ? /[.,]/ : /\./;
  const cleaned = raw.replace(locale === "fr" ? /[^\d.,]/g : /[^\d.]/g, "");
  const at = cleaned.search(marks);
  const whole = (at < 0 ? cleaned : cleaned.slice(0, at)).replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 9);
  const cents = at < 0 ? null : cleaned.slice(at + 1).replace(/\D/g, "").slice(0, 2);
  const grouped = whole === "" ? (cents === null ? "" : "0") : new Intl.NumberFormat(numberLocale(locale), { maximumFractionDigits: 0, useGrouping: true }).format(Number(whole));
  const text = cents === null ? grouped : `${grouped}${locale === "fr" ? "," : "."}${cents}`;
  const value = Number(`${whole || "0"}.${cents || "0"}`);
  return { text, value: Number.isFinite(value) && value > 0 ? value : 0 };
}

/** How a saved amount shows in a money field: grouped, with cents only when there are some. */
export function moneyText(value: number, locale: Locale): string {
  if (!Number.isFinite(value) || value <= 0) return "";
  return new Intl.NumberFormat(numberLocale(locale), { maximumFractionDigits: 2, useGrouping: true }).format(value);
}
