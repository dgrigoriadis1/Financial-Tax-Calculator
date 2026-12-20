import { describe, expect, it } from "vitest";
import { familySummary, kidPlans, monthsLeft, upcomingShared } from "../lib/family/engine";
import type { MyShared } from "../lib/household/schema";

const kid = (name: string, age: number, yearIn: number, lifetimeIn = 0) => ({ name, age, yearIn, lifetimeIn });

describe("family stack", () => {
  it("counts the months left in the year, this one included", () => {
    expect(monthsLeft("2026-12-19")).toBe(1);
    expect(monthsLeft("2026-01-05")).toBe(12);
    expect(monthsLeft("2026-07-01")).toBe(6);
  });

  it("works out each child's grant and what's left for the full $500", () => {
    const [a, b, c] = kidPlans([kid("Leo", 6, 1000, 8000), kid("Mia", 3, 2500), kid("Sam", 18, 0)], "2026-07-01");
    // CRA: 20% of the first $2,500 a year, so $1,000 earns $200 and $1,500 more is needed.
    expect(a).toMatchObject({ grantThisYear: 200, toFullGrant: 1500, perMonth: 250, lifetimeLeft: 42000, grantAge: true });
    expect(b).toMatchObject({ grantThisYear: 500, toFullGrant: 0, perMonth: 0 });
    // Past 17 at year end: no grant, nothing to chase.
    expect(c).toMatchObject({ grantThisYear: 0, toFullGrant: 0, grantAge: false });
  });

  it("lists shared costs coming up in 12 months, yearly ones rolled forward, soonest first", () => {
    const mine: MyShared = {
      fraction: 0.5,
      monthly: 900,
      bills: [],
      planned: [
        { id: "s1", name: "Daycare deposit", amount: 250, date: "2027-02-01", yearly: false, kind: "other" },
        { id: "s2", name: "Family trip", amount: 1500, date: "2026-08-10", yearly: true, kind: "other" },
        { id: "s3", name: "Old fridge", amount: 600, date: "2026-03-01", yearly: false, kind: "other" },
        { id: "s4", name: "Far away", amount: 100, date: "2028-06-01", yearly: false, kind: "other" },
      ] as MyShared["planned"],
    };
    expect(upcomingShared(mine, "2026-12-19")).toEqual([
      { name: "Daycare deposit", date: "2027-02-01", myAmount: 250 },
      { name: "Family trip", date: "2027-08-10", myAmount: 1500 },
    ]);
    expect(upcomingShared(null, "2026-12-19")).toEqual([]);
  });

  it("adds it up, and says when there's nothing family-related yet", () => {
    const s = familySummary([kid("Leo", 6, 1000), kid("Mia", 3, 0)], null, "2026-12-19");
    expect(s.kidsToFullGrant).toBe(4000);
    expect(s.kidsPerMonth).toBe(4000);
    expect(s.any).toBe(true);
    expect(familySummary([], null, "2026-12-19").any).toBe(false);
  });
});
