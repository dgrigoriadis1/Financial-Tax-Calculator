import { describe, expect, it } from "vitest";
import { BANK_PLANS, BANK_TIERS, CIBC_CARD_CHOICE, PLAN_IDS, accountsByBank, cardPerks, heldPerk, stillOn, tierStatus, waiveOn } from "../lib/accounts/banks";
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
      expect(x.sourceUrl).toMatch(/^https:\/\/www\.(cibc\.com|rbcroyalbank\.com|td\.com|scotiabank\.com|bmo\.com|nbc\.ca|desjardins\.com)\//);
      expect(x.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("carries National Bank The Connected and the four Desjardins plans (each bank's page, read Dec 25, 2026)", () => {
    const connected = BANK_PLANS.find((p) => p.id === "nbc-connected")!;
    expect([connected.monthlyFee, connected.waiveBalance, connected.rebates[0].upTo, connected.rebates[0].once, connected.note]).toEqual([15.95, 4_500, 30, true, "nbcConnected"]);
    const dj = BANK_PLANS.filter((p) => p.bank === "desjardins");
    expect(dj.map((p) => [p.monthlyFee, p.waiveBalance])).toEqual([[3.95, 1_500], [10.95, 3_000], [15.95, 4_000], [23.95, 5_000]]);
    // No Desjardins plan takes anything off a card fee.
    expect(dj.every((p) => p.rebates.length === 0)).toBe(true);
    expect(PLAN_IDS).toContain("desjardins-unlimited-plus");
  });

  it("keeps CIBC's tier card rebate as a Smart Benefits choice from Jan 1, 2027 (CIBC's notice, read Dec 24, 2026)", () => {
    const now = cardPerks("cibc-aventura-vi", 139, "2026-12-24");
    expect(now.map((p) => [p.source, p.amount, p.choiceFrom])).toEqual([
      ["tier-2", 50, "2027-01-01"],
      ["tier-3", 139, "2027-01-01"],
    ]);
    expect(cardPerks("cibc-aventura-vi", 139, "2027-01-01")).toHaveLength(2);
    expect(stillOn("2026-12-31", "2026-12-31")).toBe(true);
    expect(stillOn(null, "2030-01-01")).toBe(true);
  });

  it("counts the CIBC tier refund in 2027 only when the person picked it", () => {
    const tiers = [tierStatus("cibc", [asset({ bank: "cibc", value: 120_000 })])!];
    const perks = cardPerks("cibc-dividend-vi", 120, "2027-02-01");
    expect(heldPerk(perks, [], tiers, "2026-12-24")?.source).toBe("tier-3");
    expect(heldPerk(perks, [], tiers, "2027-02-01")).toBeNull();
    expect(heldPerk(perks, [CIBC_CARD_CHOICE], tiers, "2027-02-01")?.amount).toBe(120);
  });

  it("moves BMO Premium's fee waiver to $7,000 on Feb 1, 2027", () => {
    const bmo = BANK_PLANS.find((p) => p.id === "bmo-premium")!;
    expect(waiveOn(bmo, "2027-01-31")).toBe(6_000);
    expect(waiveOn(bmo, "2027-02-01")).toBe(7_000);
    expect(cardPerks("bmo-eclipse-vi", 120, "2027-02-01")[0].waiveBalance).toBe(7_000);
  });

  it("lists Scotiabank's Preferred Package and National Bank's one-time discount", () => {
    expect(cardPerks("scotia-gold-amex", 120, "2027-01-15").map((p) => [p.source, p.amount, p.condition ?? null])).toEqual([
      ["scotia-ultimate", 120, null],
      ["scotia-preferred", 40, "scotiaSpend"],
    ]);
    const [nbc] = cardPerks("nbc-world-elite", 150, "2027-01-15");
    expect(nbc).toMatchObject({ source: "nbc-total", amount: 150, once: true });
    expect(heldPerk([nbc], ["nbc-total"], [], "2027-01-15")).toBeNull();
    expect(BANK_PLANS.find((p) => p.id === "scotia-ultimate")?.freeTrades).toBe(100);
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
    expect(heldPerk(perks, [], tiers, "2026-12-24")?.source).toBe("tier-3");
    expect(heldPerk(cardPerks("td-aeroplan-vi", 139, "2027-01-15"), ["td-all-inclusive"], [], "2027-01-15")?.amount).toBe(139);
    expect(heldPerk(cardPerks("td-aeroplan-vi", 139, "2027-01-15"), [], [], "2027-01-15")).toBeNull();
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
