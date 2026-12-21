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

export interface StatementDue {
  /** The card's place in the profile's debts list, from 1, as the debts editor numbers it. */
  card: number;
  date: string;
}

const dayAfter = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

/**
 * Every card's statement dates from today to `until` (YYYY-MM-DD, inclusive),
 * by date, then card. Only cards with a statement day; nothing else from the
 * profile is used, so no amount comes with them.
 */
export function statementDates(debts: { kind: string; statementDay?: number }[], today: string, until: string): StatementDue[] {
  const out: StatementDue[] = [];
  debts.forEach((d, i) => {
    if (d.kind !== "card") return;
    let next = nextStatementDate(today, d.statementDay);
    while (next && next <= until) {
      out.push({ card: i + 1, date: next });
      next = nextStatementDate(dayAfter(next), d.statementDay);
    }
  });
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.card - b.card));
}
