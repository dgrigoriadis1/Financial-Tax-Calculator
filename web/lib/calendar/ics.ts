/**
 * The private calendar feed for Coming up (backlog 8c, Dimitri: "Add both").
 * Turns the shared profile into an iCalendar (RFC 5545) feed: bills and
 * planned expenses for the next 12 months, plus RRSP, FHSA and TFSA dates,
 * and each credit card's statement dates when the person gave a statement day.
 * All-day events only; amounts are in the title so they show on a phone.
 * Nothing here is calculated anew: the dates come from the budget and the
 * savings room engines, so the feed matches the pages.
 */
import { buildPlan, type Occurrence, hasPay } from "../budget/engine";
import { hasBudget } from "../budget/schema";
import type { Profile } from "../profile/schema";
import { runRoom } from "../room/engine";
import { statementDates } from "../credit/engine";

/** How far ahead card statement dates go: a year, like bills. */
const YEAR_DAYS = 365;

export type FeedLabels = {
  calendarName: string;
  rrspDeadline: string;
  fhsaDeadline: string;
  tfsaIncrease: string;
  /** "Card {n} statement", and the line on why its date matters. */
  statement: string;
  statementNote: string;
  /** Shown in each event's notes, with the page to open. */
  openIn: string;
};

export interface FeedEvent {
  uid: string;
  date: string;
  title: string;
  description: string;
}

const esc = (text: string) => text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** RFC 5545 lines are at most 75 octets; longer ones continue on the next line after a space. */
function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts: string[] = [];
  let current = "";
  let size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > (parts.length === 0 ? 75 : 74)) {
      parts.push(current);
      current = "";
      size = 0;
    }
    current += ch;
    size += n;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

const ymd = (iso: string) => iso.replace(/-/g, "");
const nextDay = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

/** Calendar apps show plain text, so the {anna} brand token becomes the word. */
export function plainLabels(labels: FeedLabels): FeedLabels {
  return Object.fromEntries(Object.entries(labels).map(([k, v]) => [k, v.replace(/\{anna\}/g, "Anna")])) as FeedLabels;
}

export function feedEvents(profile: Profile, today: string, labels: FeedLabels, money: (n: number) => string, base: string): FeedEvent[] {
  const { province, income, spend, budget, rrsp, rrspRoom, tfsaRoom, fhsaRoom } = profile;
  const events: FeedEvent[] = [];
  if (hasPay(income, budget) && hasBudget(budget)) {
    const plan = buildPlan({ province, income, spend, budget }, today);
    for (const o of plan.yearAhead as Occurrence[]) {
      events.push({
        uid: `${o.source}-${o.id}-${o.date}`,
        date: o.date,
        title: `${o.name}: ${money(o.amount)}`,
        description: `${labels.openIn} ${base}/budget`,
      });
    }
  }
  const room = runRoom({ province, income, rrspRoom, rrspPlanned: rrsp, tfsaRoom, fhsaRoom, monthlyLeftover: 0 }, today);
  if (room.rrsp.deadline && (rrspRoom > 0 || rrsp > 0)) {
    events.push({ uid: `rrsp-deadline-${room.rrsp.deadline}`, date: room.rrsp.deadline, title: labels.rrspDeadline, description: `${labels.openIn} ${base}/tools/savings-room` });
  }
  if (fhsaRoom > 0) {
    events.push({ uid: `fhsa-deadline-${room.fhsa.deadline}`, date: room.fhsa.deadline, title: labels.fhsaDeadline, description: `${labels.openIn} ${base}/tools/savings-room` });
  }
  if (room.tfsa.nextDate && room.tfsa.nextIncrease > 0) {
    events.push({
      uid: `tfsa-increase-${room.tfsa.nextDate}`,
      date: room.tfsa.nextDate,
      title: `${labels.tfsaIncrease}: ${money(room.tfsa.nextIncrease)}`,
      description: `${labels.openIn} ${base}/tools/savings-room`,
    });
  }
  // Card statement dates (idea 20): the card's number and the date, no amounts.
  const until = new Date(`${today}T00:00:00Z`);
  until.setUTCDate(until.getUTCDate() + YEAR_DAYS - 1);
  for (const s of statementDates(profile.debts, today, until.toISOString().slice(0, 10))) {
    events.push({
      uid: `statement-${s.card}-${s.date}`,
      date: s.date,
      title: labels.statement.replace("{n}", String(s.card)),
      description: `${labels.statementNote} ${labels.openIn} ${base}/net-worth`,
    });
  }
  return events.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** The whole feed as text. `stamp` is the time the feed was made, as YYYYMMDDTHHMMSSZ. */
export function buildIcs(events: FeedEvent[], calendarName: string, stamp: string): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Anna//Coming up//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(calendarName)}`,
    "REFRESH-INTERVAL;VALUE=DURATION:PT12H",
    "X-PUBLISHED-TTL:PT12H",
  ];
  for (const e of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${esc(e.uid)}@anna`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(e.date)}`,
      `DTEND;VALUE=DATE:${ymd(nextDay(e.date))}`,
      `SUMMARY:${esc(e.title)}`,
      `DESCRIPTION:${esc(e.description)}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** 32 random bytes as 64 hex characters. */
export function newFeedToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export const isFeedToken = (t: string) => /^[a-f0-9]{64}$/.test(t);
