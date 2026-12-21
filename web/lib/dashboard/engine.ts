/**
 * The dashboard (MVP tool 5): one view that pulls every tool together from the
 * shared profile. "Anna found $X a year" is the money check's total; the rest
 * comes from the budget and the savings room. Nothing new is calculated here,
 * so every number matches the tool it links to.
 */
import type { Card } from "../cards/engine";
import { runMoneyCheck, type CheckResult } from "../check/engine";
import { buildPlan, dayOf, hasPay, isoOf, type Plan } from "../budget/engine";
import { statementDates } from "../credit/engine";
import { hasBudget } from "../budget/schema";
import type { Profile } from "../profile/schema";
import { runRoom, type RoomResult } from "../room/engine";
import { expectedSlips, type ExpectedSlip, type SlipId } from "../slips/engine";
import { CURRENT_TAX_YEAR } from "../tax/years";

export type AgendaKind = "bill" | "planned" | "rrspDeadline" | "fhsaDeadline" | "tfsaIncrease" | "slips" | "statement";

export interface AgendaItem {
  date: string;
  kind: AgendaKind;
  name: string;
  amount: number;
  /** Where to act on it. */
  href: string;
  /** For "slips": which slips are due that day. */
  slips?: SlipId[];
  /** For "statement": the card's number in the profile's debts list. */
  card?: number;
}

export interface Dashboard {
  check: CheckResult;
  plan: Plan | null;
  room: RoomResult;
  /** Average left over per month over the next 12 months, 0 without a budget. */
  monthlyLeftover: number;
  agenda: AgendaItem[];
  /** Tax slips to expect for the current tax year. */
  slips: ExpectedSlip[];
  /** Which tools still have nothing to show. */
  missing: { income: boolean; spend: boolean; budget: boolean; room: boolean };
}

/** How far ahead the agenda looks. Deadlines show earlier so there's time to act. */
export const AGENDA_DAYS = 60;
export const DEADLINE_DAYS = 90;

export function buildDashboard(profile: Profile, cards: Card[], today: string): Dashboard {
  const { province, income, rrsp, spend, currentCard, travel, budget, rrspRoom, tfsaRoom, fhsaRoom, goals } = profile;
  const check = runMoneyCheck({ province, income, rrsp, spend, currentCard, travel }, cards);
  const paid = hasPay(income, budget);
  const withBudget = hasBudget(budget) && paid;
  const plan = paid ? buildPlan({ province, income, spend, budget, goals }, today) : null;
  const monthlyLeftover = withBudget && plan ? Math.max(0, plan.months.reduce((s, m) => s + m.leftOver, 0) / plan.months.length) : 0;
  const room = runRoom({ province, income, rrspRoom, rrspPlanned: rrsp, tfsaRoom, fhsaRoom, monthlyLeftover }, today);

  const t = dayOf(today);
  const within = (date: string, days: number) => dayOf(date) >= t && dayOf(date) <= t + days;
  const agenda: AgendaItem[] = [];
  if (plan && withBudget) {
    for (const o of plan.comingUp) {
      if (within(o.date, AGENDA_DAYS)) agenda.push({ date: o.date, kind: o.source, name: o.name, amount: o.amount, href: "/budget" });
    }
  }
  if (room.rrsp.deadline && within(room.rrsp.deadline, DEADLINE_DAYS)) {
    agenda.push({ date: room.rrsp.deadline, kind: "rrspDeadline", name: "", amount: room.rrsp.contribution, href: "/tools/savings-room" });
  }
  if (fhsaRoom > 0 && within(room.fhsa.deadline, DEADLINE_DAYS)) {
    agenda.push({ date: room.fhsa.deadline, kind: "fhsaDeadline", name: "", amount: room.fhsa.contribution, href: "/tools/savings-room" });
  }
  if (room.tfsa.nextDate && within(room.tfsa.nextDate, AGENDA_DAYS)) {
    agenda.push({ date: room.tfsa.nextDate, kind: "tfsaIncrease", name: "", amount: room.tfsa.nextIncrease, href: "/tools/savings-room" });
  }
  const slips = expectedSlips(profile, CURRENT_TAX_YEAR);
  const byDate = new Map<string, SlipId[]>();
  for (const s of slips) if (s.dueOn) byDate.set(s.dueOn, [...(byDate.get(s.dueOn) ?? []), s.id]);
  for (const [date, ids] of byDate) {
    if (within(date, DEADLINE_DAYS)) agenda.push({ date, kind: "slips", name: "", amount: 0, href: "/dashboard#slips", slips: ids });
  }
  // Card statement dates (idea 20): paying part before one lowers what the card reports.
  for (const s of statementDates(profile.debts, today, isoOf(t + AGENDA_DAYS))) {
    agenda.push({ date: s.date, kind: "statement", name: "", amount: 0, href: "/net-worth", card: s.card });
  }
  agenda.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  return {
    check,
    plan: withBudget ? plan : null,
    room,
    monthlyLeftover,
    agenda,
    slips,
    missing: {
      income: income <= 0,
      spend: Object.keys(spend).length === 0,
      budget: !hasBudget(budget),
      room: rrspRoom <= 0 && tfsaRoom <= 0 && fhsaRoom <= 0,
    },
  };
}
