import { describe, expect, it } from "vitest";
import { feeCheck, netWorth, type Asset } from "../lib/networth/engine";

const a = (kind: Asset["kind"], value: number, feePct = 0, accountFee = 0): Asset => ({ kind, name: "", value, feePct, accountFee, interest: 0, eligDiv: 0, nonEligDiv: 0, stocksPct: 0 });

describe("net worth", () => {
  it("adds what you own, takes off what you owe, and groups by kind", () => {
    const r = netWorth([a("tfsa", 20000), a("tfsa", 5000), a("chequing", 3000), a("car", 12000)], [{ balance: 2500 }, { balance: 9000 }]);
    expect(r.own).toBe(40000);
    expect(r.owe).toBe(11500);
    expect(r.net).toBe(28500);
    expect(r.byKind).toEqual([
      { kind: "chequing", value: 3000 },
      { kind: "tfsa", value: 25000 },
      { kind: "car", value: 12000 },
    ]);
  });

  it("can be below zero", () => {
    expect(netWorth([a("chequing", 1000)], [{ balance: 30000 }]).net).toBe(-29000);
  });
});

describe("investment fee check", () => {
  it("turns fund fees and account fees into dollars a year", () => {
    // $50,000 at 2.0% = $1,000; $20,000 at 0.25% = $50 plus $100 account fee.
    const r = feeCheck([a("rrsp", 50000, 2), a("tfsa", 20000, 0.25, 100), a("chequing", 5000, 1)])!;
    expect(r.yearly).toBe(1150);
    expect(r.over25).toBe(28750);
    expect(r.averagePct).toBe(1.5); // $1,050 of fund fees on $70,000
    expect(r.lines.map((l) => l.index)).toEqual([0, 1]);
  });

  it("is null with no fees entered, and caps a typo'd fee at 5%", () => {
    expect(feeCheck([a("tfsa", 10000)])).toBeNull();
    expect(feeCheck([a("tfsa", 10000, 50)])!.yearly).toBe(500);
  });
});
