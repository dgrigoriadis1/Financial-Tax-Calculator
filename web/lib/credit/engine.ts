/**
 * Card payment timing (idea 20, Dimitri Dec 20, 2026: "Both").
 * A card reports its balance to the credit bureaus about once a month,
 * usually the statement balance, and the share of the limit in use is a big
 * factor in a credit score. Paying part of the balance before the statement
 * date lowers what gets reported. Equifax Canada, "What is credit
 * utilization?" (June 19, 2025, read Dec 20, 2026), suggests making several
 * payments in a month for this reason. Equifax gives no target percentage,
 * so Anna shows the share in use and the date, and sets no goal.
 */

export const UTILIZATION_SOURCE = "https://www.equifax.ca/personal/education/credit-score/articles/-/learn/what-is-credit-utilization/";

const pos = (n: number | undefined) => (typeof n === "number" && Number.isFinite(n) && n > 0 ? n : 0);

/** Share of a limit in use, in percent, or null without a limit. */
export function utilization(balance: number, limit: number | undefined): number | null {
  const l = pos(limit);
  if (l === 0) return null;
  return Math.round((pos(balance) / l) * 1000) / 10;
}

/** Share in use across every card that has a limit. */
export function overallUtilization(cards: { balance: number; limit?: number }[]): number | null {
  const withLimit = cards.filter((c) => pos(c.limit) > 0);
  if (withLimit.length === 0) return null;
  const used = withLimit.reduce((s, c) => s + pos(c.balance), 0);
  const total = withLimit.reduce((s, c) => s + pos(c.limit), 0);
  return Math.round((used / total) * 1000) / 10;
}

/** The next statement date on or after today, as YYYY-MM-DD; a day past a short month's end falls on its last day. */
export function nextStatementDate(today: string, day: number | undefined): string | null {
  const d = Math.floor(pos(day));
  if (d < 1 || d > 31) return null;
  const [y, m, dd] = today.split("-").map(Number);
  const pick = (year: number, month: number) => {
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return new Date(Date.UTC(year, month - 1, Math.min(d, last)));
  };
  let date = pick(y, m);
  if (date.getUTCDate() < dd) date = m === 12 ? pick(y + 1, 1) : pick(y, m + 1);
  return date.toISOString().slice(0, 10);
}
