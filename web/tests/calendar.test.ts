import { describe, expect, it } from "vitest";
import { buildIcs, feedEvents, isFeedToken, newFeedToken, plainLabels } from "../lib/calendar/ics";
import { EMPTY_PROFILE } from "../lib/profile/schema";
import { EMPTY_BUDGET } from "../lib/budget/schema";
import { dictionaries } from "../lib/i18n/dictionaries";

const money = (n: number) => `$${Math.round(n)}`;
const labels = plainLabels(dictionaries.en.calendar);

describe("calendar feed", () => {
  it("makes 64-character hex tokens that differ each time", () => {
    const a = newFeedToken();
    expect(isFeedToken(a)).toBe(true);
    expect(a).not.toBe(newFeedToken());
    expect(isFeedToken("../etc")).toBe(false);
  });

  it("lists monthly bills, planned expenses and savings dates for the year ahead", () => {
    const profile = {
      ...EMPTY_PROFILE,
      province: "ON" as const,
      income: 70000,
      rrspRoom: 5000,
      tfsaRoom: 1000,
      budget: {
        ...EMPTY_BUDGET,
        bills: [{ id: "rent", name: "Rent", amount: 1500, every: "month" as const, day: 1, month: 1 }],
        planned: [{ id: "gift", name: "Mom's gift", amount: 200, date: "2027-05-10", yearly: false, kind: "gift" as const }],
      },
    };
    const events = feedEvents(profile, "2026-12-14", labels, money, "https://anna.example");
    expect(events.filter((e) => e.title.startsWith("Rent")).length).toBeGreaterThanOrEqual(11);
    expect(events.some((e) => e.date === "2027-05-10" && e.title === "Mom's gift: $200")).toBe(true);
    expect(events.some((e) => e.date === "2027-03-01" && e.title === "RRSP deadline")).toBe(true);
    expect(events.some((e) => e.date === "2027-01-01" && e.title.startsWith("TFSA room grows"))).toBe(true);
    expect(events.every((e) => e.description.startsWith("Open in Anna: https://anna.example/"))).toBe(true);
  });

  it("writes valid all-day iCalendar events with escaped text and CRLF lines", () => {
    const ics = buildIcs([{ uid: "a", date: "2027-01-01", title: "Rent, hydro; misc", description: "x" }], "Anna", "20261214T000000Z");
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("DTSTART;VALUE=DATE:20270101\r\nDTEND;VALUE=DATE:20270102");
    expect(ics).toContain("SUMMARY:Rent\\, hydro\\; misc");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
});
