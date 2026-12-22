import { describe, expect, it } from "vitest";
import { BROKERAGE_IDS, BROKERAGE_INFO, brokerageCost, EMPTY_BROKERAGE, feeApplies, parseBrokerage, typedPct, type BrokerageInputs } from "../lib/brokerage/engine";
import { BROKERAGES } from "../lib/fx/engine";
import type { Asset } from "../lib/networth/engine";
import { parseProfile } from "../lib/profile/schema";

const asset = (patch: Partial<Asset>): Asset => ({ kind: "tfsa", name: "", value: 0, feePct: 0, accountFee: 0, interest: 0, eligDiv: 0, nonEligDiv: 0, stocksPct: 0, ...patch });

const base: BrokerageInputs = {
  setup: EMPTY_BROKERAGE,
  fx: { yearly: 0, size: 0, own: "" },
  assets: [],
  savingsRate: 0,
  province: "ON",
  income: 0,
};
const line = (r: ReturnType<typeof brokerageCost>, part: string) => r.lines.find((l) => l.part === part)!;

describe("brokerage list", () => {
  it("lists every brokerage once, each with its own page, and points at a published currency rate where there is one", () => {
    expect(BROKERAGE_INFO.map((b) => b.id)).toEqual([...BROKERAGE_IDS]);
    for (const b of BROKERAGE_INFO) {
      expect(b.source).toMatch(/^https:\/\//);
      if (b.fxId) expect(BROKERAGES.some((x) => x.id === b.fxId)).toBe(true);
    }
  });
});

describe("true cost of your brokerage", () => {
  it("asks for the brokerage first and counts nothing on an empty profile", () => {
    const r = brokerageCost(base);
    expect(r.counted).toBe(0);
    expect(r.total).toBe(0);
    expect(r.biggest).toBeNull();
    expect(line(r, "fx").need).toBe("fxYearly");
    expect(line(r, "account").need).toBe("brokerage");
  });

  it("prices currency conversion at the brokerage's published rate for the usual conversion size", () => {
    const r = brokerageCost({ ...base, setup: { ...EMPTY_BROKERAGE, id: "wealthsimpleCad" }, fx: { yearly: 10000, size: 0, own: "" } });
    expect(line(r, "fx").yearly).toBe(150);
    expect(line(r, "fx").detail.from).toBe("published");
    // RBC's spread drops to 1.1% from US$25,000 a conversion.
    const rbc = brokerageCost({ ...base, setup: { ...EMPTY_BROKERAGE, id: "rbc" }, fx: { yearly: 50000, size: 25000, own: "" } });
    expect(line(rbc, "fx").yearly).toBe(550);
  });

  it("uses the person's own rate first, and asks for one when the brokerage doesn't publish it", () => {
    const own = brokerageCost({ ...base, setup: { ...EMPTY_BROKERAGE, id: "rbc" }, fx: { yearly: 10000, size: 0, own: "0,5" } });
    expect(line(own, "fx").yearly).toBe(50);
    expect(line(own, "fx").detail.from).toBe("own");
    const td = brokerageCost({ ...base, setup: { ...EMPTY_BROKERAGE, id: "td" }, fx: { yearly: 10000, size: 0, own: "" } });
    expect(line(td, "fx").yearly).toBeNull();
    expect(line(td, "fx").need).toBe("fxRate");
  });

  it("counts uninvested cash against the savings rate the person already has, with the brokerage's listed 0%", () => {
    const r = brokerageCost({ ...base, setup: { id: "nbdb", cash: 5000, cashRate: "" }, savingsRate: 1.5 });
    expect(line(r, "cash").yearly).toBe(75);
    expect(line(r, "cash").detail.from).toBe("published");
    const typed = brokerageCost({ ...base, setup: { id: "questrade", cash: 5000, cashRate: "0.5" }, savingsRate: 1.5 });
    expect(line(typed, "cash").yearly).toBe(50);
    // A brokerage that pays more than the savings rate costs nothing here.
    const more = brokerageCost({ ...base, setup: { id: "questrade", cash: 5000, cashRate: "2" }, savingsRate: 1.5 });
    expect(line(more, "cash").yearly).toBe(0);
    // No listed rate and none typed: ask for it.
    expect(line(brokerageCost({ ...base, setup: { id: "questrade", cash: 5000, cashRate: "" }, savingsRate: 1.5 }), "cash").need).toBe("cashRate");
    expect(line(brokerageCost({ ...base, setup: { id: "rbc", cash: 5000, cashRate: "" } }), "cash").need).toBe("savingsRate");
  });

  it("takes fund fees from the net worth accounts", () => {
    const r = brokerageCost({ ...base, assets: [asset({ value: 40000, feePct: 0.25 }), asset({ kind: "savings", value: 9000, feePct: 2 })] });
    expect(line(r, "funds").yearly).toBe(100);
    expect(line(r, "funds").detail.amount).toBe(40000);
  });

  it("applies a published account fee only below the brokerage's threshold", () => {
    const small = [asset({ value: 8000 })];
    const big = [asset({ value: 25000 })];
    expect(line(brokerageCost({ ...base, setup: { ...EMPTY_BROKERAGE, id: "td" }, assets: small }), "account").yearly).toBe(100);
    expect(line(brokerageCost({ ...base, setup: { ...EMPTY_BROKERAGE, id: "td" }, assets: big }), "account").yearly).toBe(0);
    expect(line(brokerageCost({ ...base, setup: { ...EMPTY_BROKERAGE, id: "nbdb" }, assets: [asset({ value: 19999 })] }), "account").yearly).toBe(100);
    expect(line(brokerageCost({ ...base, setup: { ...EMPTY_BROKERAGE, id: "rbc" }, assets: small }), "account").yearly).toBe(0);
    expect(line(brokerageCost({ ...base, setup: { ...EMPTY_BROKERAGE, id: "wealthsimpleUsd" }, assets: big }), "account").yearly).toBe(120);
    // CIBC: "$10,000 or less".
    const cibc = BROKERAGE_INFO.find((b) => b.id === "cibc")!.accountFee!;
    expect(feeApplies(cibc, 10000)).toBe(true);
    expect(feeApplies(cibc, 10000.01)).toBe(false);
  });

  it("uses account fees the person typed instead of the published rule, so nothing counts twice", () => {
    const r = brokerageCost({ ...base, setup: { ...EMPTY_BROKERAGE, id: "td" }, assets: [asset({ value: 8000, accountFee: 60 })] });
    expect(line(r, "account").yearly).toBe(60);
    expect(line(r, "account").detail.from).toBe("typed");
    expect(line(brokerageCost({ ...base, setup: { ...EMPTY_BROKERAGE, id: "other" } }), "account").need).toBe("accountFee");
  });

  it("adds the parts it can count and names the biggest", () => {
    const r = brokerageCost({
      ...base,
      setup: { id: "cibc", cash: 2000, cashRate: "" },
      fx: { yearly: 10000, size: 0, own: "" },
      savingsRate: 2,
      assets: [asset({ value: 9000, feePct: 0.2 })],
    });
    // 1.7% of $10,000 + 2% of $2,000 + 0.2% of $9,000 + $100 under $10,000.
    expect(r.lines.map((l) => l.yearly)).toEqual([170, 40, 18, 100]);
    expect(r.total).toBe(328);
    expect(r.counted).toBe(4);
    expect(r.biggest).toBe("fx");
  });
});

describe("reading the brokerage answers", () => {
  it("keeps good answers and drops broken ones on their own", () => {
    expect(parseBrokerage({ id: "questrade", cash: "1500.5", cashRate: "0.5" })).toEqual({ id: "questrade", cash: 1500.5, cashRate: "0.5" });
    expect(parseBrokerage({ id: "nope", cash: -4, cashRate: "abc" })).toEqual(EMPTY_BROKERAGE);
    expect(parseBrokerage(null)).toEqual(EMPTY_BROKERAGE);
    expect(parseProfile({ brokerage: { id: "other", cash: 300 } }).brokerage).toEqual({ id: "other", cash: 300, cashRate: "" });
    expect(parseProfile({}).brokerage).toEqual(EMPTY_BROKERAGE);
  });

  it("reads a typed percent, with a comma too, and caps it", () => {
    expect(typedPct("")).toBeNull();
    expect(typedPct("1,25")).toBe(1.25);
    expect(typedPct("99")).toBe(30);
    expect(typedPct("x")).toBeNull();
  });
});
