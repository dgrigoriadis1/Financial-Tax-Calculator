import { describe, expect, it } from "vitest";
import { addPoint, recordMonth, worthChange } from "../lib/networth/history";
import { incomeAfterTax, incomeTotals } from "../lib/networth/income";
import type { Asset } from "../lib/networth/engine";
import { parseProfile } from "../lib/profile/schema";

const a = (kind: Asset["kind"], interest = 0, eligDiv = 0, nonEligDiv = 0): Asset => ({ kind, name: "", value: 10000, feePct: 0, accountFee: 0, interest, eligDiv, nonEligDiv, stocksPct: 0 });

describe("net worth history", () => {
  it("records one point a month, updating it in place and keeping its note", () => {
    let h = addPoint([], "2026-06", 20000, "bought the car <b>");
    expect(h[0].note).toBe("bought the car b");
    h = recordMonth(h, "2026-12", 31000);
    h = recordMonth(h, "2026-12", 32000);
    expect(h).toEqual([
      { month: "2026-06", net: 20000, note: "bought the car b" },
      { month: "2026-12", net: 32000, note: "" },
    ]);
    expect(recordMonth(h, "2026-12", 32000)).toBe(h);
    expect(worthChange(h)!.since).toBe(12000);
  });

  it("drops a bad entry from a stored list without losing the rest", () => {
    const p = parseProfile({ worthHistory: [{ month: "2026-13", net: 1 }, { month: "2026-11", net: "500", note: 3 }] });
    expect(p.worthHistory).toEqual([{ month: "2026-11", net: 500, note: "" }]);
  });
});

describe("investment income after tax", () => {
  it("adds income from taxable accounts only", () => {
    expect(incomeTotals([a("savings", 300), a("nonRegistered", 0, 1000, 200), a("tfsa", 999, 999)])).toEqual({ interest: 300, eligDiv: 1000, nonEligDiv: 200 });
  });

  it("taxes interest at the full marginal rate: Ontario, $60,000 salary", () => {
    // Federal 20.5% + Ontario 9.15% = 29.65% of $1,000 interest.
    const r = incomeAfterTax("ON", 60000, 0, { interest: 1000, eligDiv: 0, nonEligDiv: 0 })!;
    expect(r.tax).toBe(296.5);
    expect(r.kept).toBe(703.5);
    expect(r.byType.interest.rate).toBeCloseTo(0.2965, 4);
  });

  it("taxes eligible dividends less than interest", () => {
    const r = incomeAfterTax("ON", 60000, 0, { interest: 1000, eligDiv: 1000, nonEligDiv: 0 })!;
    expect(r.byType.eligDiv.rate).toBeLessThan(r.byType.interest.rate);
    expect(r.income).toBe(2000);
    expect(incomeAfterTax("ON", 60000, 0, { interest: 0, eligDiv: 0, nonEligDiv: 0 })).toBeNull();
  });
});
