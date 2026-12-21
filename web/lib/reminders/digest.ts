/**
 * Reminders (backlog 9, opt-in): the weekly "what's coming" email and a
 * heads-up a few days before each bill. Dimitri said "Not yet" to an email
 * service on Dec 14, 2026, so nothing is sent: this builds the content, and
 * the budget page shows it as a preview. When sending is switched on, the
 * sender uses these same functions, so the email matches the preview.
 *
 * Everything comes from the dashboard's agenda, so dates and amounts match
 * the budget and savings room.
 */
import { buildDashboard, type AgendaItem } from "../dashboard/engine";
import { dayOf, isoOf } from "../budget/engine";
import type { Profile } from "../profile/schema";

export const DIGEST_DAYS = 7;

export interface Digest {
  /** YYYY-MM-DD the week starts (today) and ends. */
  from: string;
  to: string;
  /** Bills, planned expenses and savings dates in the next 7 days. */
  items: AgendaItem[];
  /** The set-aside for the next payday when it falls in the week. */
  setAside: { date: string; amount: number } | null;
  /** Heads-ups that would go out today: bills and plans due in exactly headsUpDays days. */
  headsUps: AgendaItem[];
}

export function buildDigest(profile: Profile, today: string): Digest {
  const dash = buildDashboard(profile, [], today);
  const t = dayOf(today);
  const to = isoOf(t + DIGEST_DAYS - 1);
  const items = dash.agenda.filter((a) => a.date >= today && a.date <= to);
  const plan = dash.plan;
  const setAside =
    plan && plan.nextPayday && plan.nextPayday <= to && plan.setAsidePerPayday > 0
      ? { date: plan.nextPayday, amount: plan.setAsidePerPayday }
      : null;
  const days = profile.reminders.headsUpDays;
  const headsUps =
    days > 0 ? dash.agenda.filter((a) => (a.kind === "bill" || a.kind === "planned") && a.date === isoOf(t + days)) : [];
  return { from: today, to, items, setAside, headsUps };
}

export interface DigestLabels {
  subject: string;
  intro: string;
  nothing: string;
  setAside: string;
  rrspDeadline: string;
  fhsaDeadline: string;
  tfsaIncrease: string;
  /** "Card {n} statement", and why its date matters. */
  statement: string;
  statementNote: string;
  footer: string;
}

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

/** The email's lines, plain text: what each item is, when, and how much. */
export function digestLines(d: Digest, l: DigestLabels, money: (n: number) => string, dateName: (iso: string) => string): string[] {
  const lines = [fill(l.intro, { from: dateName(d.from), to: dateName(d.to) })];
  if (d.items.length === 0 && !d.setAside) lines.push(l.nothing);
  for (const a of d.items) {
    const what =
      a.kind === "rrspDeadline"
        ? l.rrspDeadline
        : a.kind === "fhsaDeadline"
          ? l.fhsaDeadline
          : a.kind === "tfsaIncrease"
            ? l.tfsaIncrease
            : a.kind === "statement"
              ? `${fill(l.statement, { n: String(a.card ?? "") })} (${l.statementNote})`
              : a.name;
    lines.push(`${dateName(a.date)}: ${what}${a.amount > 0 ? `, ${money(a.amount)}` : ""}`);
  }
  if (d.setAside) lines.push(fill(l.setAside, { amount: money(d.setAside.amount), date: dateName(d.setAside.date) }));
  lines.push(l.footer);
  return lines;
}
