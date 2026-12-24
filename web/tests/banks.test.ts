import { describe, expect, it } from "vitest";
import { BANK_PLANS, BANK_TIERS, PLAN_IDS, accountsByBank, cardPerks, heldPerk, stillOn, tierStatus } from "../lib/accounts/banks";
import { EMPTY_PROFILE, parseProfile } from "../lib/profile/schema";
import type { Asset } from "../lib/networth/engine";

const asset = (patch: Partial<Asset>): Asset => ({
  kind: "chequing",
  name: "",
  value: 0,
  feePct: 0,
  accountFee: 0,
  interest: 0,
  eligDiv: 0,
  nonEligDiv: 0,
  stocksPct: 0,
  ...patch,
});

describe("bank perk data", () => {
  it("cites each bank's own page with a read date", () => {
    for (const x of [...BANK_PLANS, ...BANK_TIERS]) {
      expect(x.sourceUrl).toMatch(/^https:\/\/www\.(cibc|rbcroyalbank|td|scotiabank|bmo)\.com\//);
      expect(x.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("ends CIBC's tier card rebate after Dec 31, 2026 (tiered banking page, read Dec 24, 2026)", () => {
    expect(cardPerks("cibc-aventura-vi", 139, "2026-12-24").map((p) => [p.source, p.amount])).toEqual([
      ["tier-2", 50],
      ["tier-3", 139],
    ]);
    expect(cardPerks("cibc-aventura-vi", 139, "2027-01-01")).toEqual([]);
    expect(stillOn("2026-12-31", "2026-12-31")).toBe(true);
    expect(stillOn(null, "2030-01-01")).toBe(true);
  });

  it("caps a plan's rebate at the card's fee", () => {
    const [td] = cardPerks("td-aeroplan-platinum", 89, "2027-01-15");
    expect(td).toMatchObject({ source: "td-all-inclusive", amount: 89, monthlyFee: 30.95, waiveBalance: 6000 });
    const [scotia] = cardPerks("scotia-passport-vi", 150, "2027-01-15");
    expect(scotia).toMatchObject({ source: "scotia-ultimate", amount: 150, waiveRelationship: 100000 });
    const [rbc] = cardPerks("rbc-avion-vi", 120, "2027-01-15");
    expect(rbc.amount).toBe(120);
    const [bmo] = cardPerks("bmo-eclipse-vi", 120, "2027-01-15");
    expect(bmo.condition).toBe("bmoSpend");
  });

  it("gives no perk to a no-fee card or a card no plan names", () => {
    expect(cardPerks("td-cash-back-visa", 0, "2027-01-15")).toEqual([]);
    expect(cardPerks("amex-cobalt", 191.88, "2027-01-15")).toEqual([]);
  });
});

describe("CIBC tiers", () => {
  it("counts chequing, savings and investment accounts at CIBC only", () => {
    const assets = [
      asset({ bank: "cibc", value: 30_000 }),
      asset({ bank: "cibc", kind: "tfsa", value: 15_000 }),
      asset({ bank: "cibc", kind: "home", value: 500_000 }),
      asset({ bank: "td", value: 90_000 }),
    ];
    const s = tierStatus("cibc", assets)!;
    expect(s.eligible).toBe(45_000);
    expect(s.tier.level).toBe(2);
    expect(s.next?.level).toBe(3);
    expect(s.gap).toBe(55_000);
  });

  it("is Tier 1 below $40,000 and the top at $100,000", () => {
    expect(tierStatus("cibc", [asset({ bank: "cibc", value: 39_999 })])!.tier.level).toBe(1);
    const top = tierStatus("cibc", [asset({ bank: "cibc", value: 100_000 })])!;
    expect([top.tier.level, top.next, top.gap]).toEqual([3, null, 0]);
    expect(tierStatus("td", [])).toBeNull();
  });
});

describe("accounts by bank", () => {
  it("groups accounts, adds yearly fees and places the card with its issuer", () => {
    const assets = [
      asset({ bank: "td", value: 10_000 }),
      asset({ value: 2_000 }),
      asset({ bank: "td", kind: "rrsp", value: 50_000, feePct: 0.5, accountFee: 25 }),
    ];
    const groups = accountsByBank(assets, { id: "td-aeroplan-vi", issuer: "TD", annualFee: 139 });
    expect(groups.map((g) => g.bank)).toEqual(["td", ""]);
    expect(groups[0]).toMatchObject({ total: 60_000, yearlyFees: 275, card: { id: "td-aeroplan-vi", annualFee: 139 } });
    expect(groups[0].accounts.map((a) => a.index)).toEqual([0, 2]);
  });

  it("shows a held plan's rebate, or a tier the balances reach", () => {
    const perks = cardPerks("cibc-dividend-vi", 120, "2026-12-24");
    const tiers = [tierStatus("cibc", [asset({ bank: "cibc", value: 120_000 })])!];
    expect(heldPerk(perks, [], tiers)?.source).toBe("tier-3");
    expect(heldPerk(cardPerks("td-aeroplan-vi", 139, "2027-01-15"), ["td-all-inclusive"], [])?.amount).toBe(139);
    expect(heldPerk(cardPerks("td-aeroplan-vi", 139, "2027-01-15"), [], [])).toBeNull();
  });
});

describe("profile", () => {
  it("keeps a known bank and known plans, and drops the rest", () => {
    const p = parseProfile({
      ...EMPTY_PROFILE,
      assets: [{ ...asset({ value: 5 }), bank: "cibc" }, { ...asset({ value: 5 }), bank: "nope" }],
      bankPlans: ["td-all-inclusive", "td-all-inclusive", "made-up", 3],
    });
    expect(p.assets.map((a) => a.bank)).toEqual(["cibc", undefined]);
    expect(p.bankPlans).toEqual(["td-all-inclusive"]);
    expect(PLAN_IDS).toContain("bmo-premium");
  });
});
