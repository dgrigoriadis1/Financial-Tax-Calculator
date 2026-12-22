/**
 * Net worth over time (Dimitri's pick, Dec 19, 2026): one point a month,
 * recorded whenever the net worth page changes, plus past months the person
 * types in, each with an optional note like "bought the car".
 */
import { cleanText } from "../security/text";

export interface WorthPoint {
  /** YYYY-MM */
  month: string;
  net: number;
  note: string;
}

export const MAX_HISTORY = 120;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

const sorted = (h: WorthPoint[]) => [...h].sort((a, b) => (a.month < b.month ? -1 : a.month > b.month ? 1 : 0)).slice(-MAX_HISTORY);

/** Sets this month's point to `net`, keeping its note; returns the same list when nothing changes. */
export function recordMonth(history: WorthPoint[], month: string, net: number): WorthPoint[] {
  if (!MONTH.test(month) || !Number.isFinite(net)) return history;
  const at = history.find((p) => p.month === month);
  if (at && at.net === net) return history;
  return sorted(at ? history.map((p) => (p.month === month ? { ...p, net } : p)) : [...history, { month, net, note: "" }]);
}

/** Adds or replaces a past month the person types in. */
export function addPoint(history: WorthPoint[], month: string, net: number, note: string): WorthPoint[] {
  if (!MONTH.test(month) || !Number.isFinite(net)) return history;
  const clean = cleanText(note, 60);
  return sorted([...history.filter((p) => p.month !== month), { month, net, note: clean }]);
}

export interface WorthChange {
  /** Change since the first point. */
  since: number;
  first: WorthPoint;
  last: WorthPoint;
}

export function worthChange(history: WorthPoint[]): WorthChange | null {
  if (history.length < 2) return null;
  const s = sorted(history);
  return { since: Math.round((s[s.length - 1].net - s[0].net) * 100) / 100, first: s[0], last: s[s.length - 1] };
}
