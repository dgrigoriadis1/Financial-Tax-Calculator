import { describe, expect, it } from "vitest";
import { actualMix, mixPercents, splitNewMoney } from "../lib/networth/mix";
import type { Asset } from "../lib/networth/engine";

const a = (kind: Asset["kind"], value: number, stocksPct = 0): Asset => ({ kind, name: "", value, feePct: 0, accountFee: 0, interest: 0, eligDiv: 0, nonEligDiv: 0, stocksPct });

describe("rebalance helper", () => {
  const assets = [a("rrsp", 60000, 100), a("tfsa", 20000, 0), a("savings", 20000), a("home", 500000)];

  it("counts investment accounts by their stock share and savings as cash, leaving the home out", () => {
    expect(actualMix(assets)).toEqual({ stocks: 60000, bonds: 20000, cash: 20000 });
    expect(mixPercents(actualMix(assets))).toEqual({ stocks: 60, bonds: 20, cash: 20 });
  });

  it("puts new money where the mix is short of the target", () => {
    // Target 60/30/10 with $10,000 more: new total $110,000; short: stocks $6,000, bonds $13,000, cash $0.
    // $19,000 short is more than $10,000, so it's split 6:13.
    const r = splitNewMoney(actualMix(assets), { stocks: 60, bonds: 30, cash: 10 }, 10000);
    expect(r).toEqual({ stocks: 3157.89, bonds: 6842.11, cash: 0 });
  });

  it("fills every gap, then splits the rest by the target", () => {
    const r = splitNewMoney({ stocks: 50, bonds: 50, cash: 0 }, { stocks: 50, bonds: 50, cash: 0 }, 100);
    expect(r).toEqual({ stocks: 50, bonds: 50, cash: 0 });
  });

  it("does nothing until the target adds up to 100", () => {
    expect(splitNewMoney(actualMix(assets), { stocks: 60, bonds: 30, cash: 0 }, 1000)).toEqual({ stocks: 0, bonds: 0, cash: 0 });
  });
});
