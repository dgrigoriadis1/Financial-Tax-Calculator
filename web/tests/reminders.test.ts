import { describe, expect, it } from "vitest";
import { buildDigest, digestLines } from "../lib/reminders/digest";
import { EMPTY_BUDGET } from "../lib/budget/schema";
import { EMPTY_PROFILE, parseProfile, type Profile } from "../lib/profile/schema";

const profile: Profile = {
  ...EMPTY_PROFILE,
  province: "ON",
  income: 60000,
  budget: {
    ...EMPTY_BUDGET,
    nextPayday: "2026-12-18",
    bills: [
      { id: "hydro", name: "Hydro", amount: 90, every: "month", day: 17, month: 1 },
      { id: "rent", name: "Rent", amount: 1500, every: "month", day: 1, month: 1 },
    ],
    planned: [{ id: "gift", name: "Mom's gift", amount: 120, date: "2026-12-24", yearly: false, kind: "gift" }],
  },
  reminders: { weekly: true, headsUpDays: 3 },
};

const labels = {
  subject: "S",
  intro: "From {from} to {to}.",
  nothing: "Nothing.",
  setAside: "Set aside {amount} on {date}.",
  rrspDeadline: "RRSP",
  fhsaDeadline: "FHSA",
  tfsaIncrease: "TFSA",
  statement: "Card {n} statement",
  statementNote: "pay part before it",
  footer: "End.",
};

describe("weekly reminder content", () => {
  it("lists the next 7 days and the payday set-aside", () => {
    const d = buildDigest(profile, "2026-12-14");
    expect(d.to).toBe("2026-12-20");
    expect(d.items.map((a) => a.name)).toEqual(["Hydro"]);
    expect(d.setAside?.date).toBe("2026-12-18");
    expect(d.setAside?.amount).toBeGreaterThan(0);
  });

  it("finds heads-ups due in exactly the chosen number of days", () => {
    expect(buildDigest(profile, "2026-12-14").headsUps.map((a) => a.name)).toEqual(["Hydro"]);
    expect(buildDigest({ ...profile, reminders: { weekly: true, headsUpDays: 0 } }, "2026-12-14").headsUps).toEqual([]);
  });

  it("writes plain lines, and says so when nothing is due", () => {
    const lines = digestLines(buildDigest(profile, "2026-12-14"), labels, (n) => `$${Math.round(n)}`, (d) => d);
    expect(lines[0]).toBe("From 2026-12-14 to 2026-12-20.");
    expect(lines).toContain("2026-12-17: Hydro, $90");
    const empty = digestLines(buildDigest(EMPTY_PROFILE, "2026-12-14"), labels, String, (d) => d);
    expect(empty).toEqual(["From 2026-12-14 to 2026-12-20.", "Nothing.", "End."]);
  });

  it("lists a card's statement date with the note and no amount", () => {
    const withCard: Profile = { ...profile, debts: [{ kind: "loan", balance: 5000, rate: 6 }, { kind: "card", balance: 800, rate: 20.99, limit: 2000, statementDay: 19 }] };
    const d = buildDigest(withCard, "2026-12-14");
    expect(d.items.find((a) => a.kind === "statement")).toMatchObject({ date: "2026-12-19", card: 2, amount: 0 });
    expect(d.headsUps.some((a) => a.kind === "statement")).toBe(false);
    const lines = digestLines(d, labels, (n) => `$${Math.round(n)}`, (x) => x);
    expect(lines).toContain("2026-12-19: Card 2 statement (pay part before it)");
  });

  it("keeps only the allowed heads-up choices", () => {
    expect(parseProfile({ reminders: { weekly: true, headsUpDays: 5 } }).reminders).toEqual({ weekly: true, headsUpDays: 0 });
    expect(parseProfile({ reminders: { weekly: "yes", headsUpDays: "7" } }).reminders).toEqual({ weekly: false, headsUpDays: 7 });
  });
});
