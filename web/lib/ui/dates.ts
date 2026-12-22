/**
 * Human dates (design system check 16): "Today", "Tomorrow", "Yesterday", then "Dec 21" within
 * the year and "Dec 21, 2027" outside it, in the page's language. A date is never shown as
 * 2026-12-21. Every day a page shows goes through here, saved names included.
 */
import type { Locale } from "../i18n/dictionaries";
import { numberLocale } from "./money";

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const WORDS: Record<Locale, { today: string; tomorrow: string; yesterday: string }> = {
  en: { today: "Today", tomorrow: "Tomorrow", yesterday: "Yesterday" },
  fr: { today: "Aujourd'hui", tomorrow: "Demain", yesterday: "Hier" },
};

/** Today in the person's own time zone, as YYYY-MM-DD. */
export function localToday(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

const dayNumber = (iso: string) => {
  const m = ISO_DAY.exec(iso);
  return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86_400_000) : NaN;
};

export interface HumanDateOptions {
  /** Today, as YYYY-MM-DD; defaults to the device's today. */
  today?: string;
  /** "Today", "Tomorrow" and "Yesterday" for those days (default). Off for a date that is kept, like a saved name. */
  relative?: boolean;
  /** Lower-case the relative words, for the middle of a sentence. */
  inSentence?: boolean;
  /** Always show the year, even within this year. */
  withYear?: boolean;
}

/** A day as people say it. Reads YYYY-MM-DD or a full ISO time (shown in the device's time zone). */
export function humanDate(at: string, locale: Locale, opts: HumanDateOptions = {}): string {
  const { relative = true, inSentence = false, withYear = false } = opts;
  const today = opts.today ?? localToday();
  const iso = ISO_DAY.test(at) ? at : localToday(new Date(at));
  const day = dayNumber(iso);
  if (Number.isNaN(day)) return "";
  if (relative) {
    const diff = day - dayNumber(today);
    const words = WORDS[locale];
    const word = diff === 0 ? words.today : diff === 1 ? words.tomorrow : diff === -1 ? words.yesterday : "";
    if (word) return inSentence ? word.toLowerCase() : word;
  }
  const sameYear = iso.slice(0, 4) === today.slice(0, 4);
  return new Intl.DateTimeFormat(numberLocale(locale), {
    month: "short",
    day: "numeric",
    ...(sameYear && !withYear ? {} : { year: "numeric" }),
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

/** Text with any YYYY-MM-DD in it turned into a human date, for names saved before this rule. */
export function withHumanDates(text: string, locale: Locale): string {
  return text.replace(/\b(\d{4}-\d{2}-\d{2})\b/g, (iso) => humanDate(iso, locale, { relative: false, withYear: true }) || iso);
}
