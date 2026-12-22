/**
 * The true cost of your brokerage (strategy plan 5.4, item 5). Most big Canadian
 * brokerages no longer charge to trade stocks and ETFs, so what a setup costs a
 * year comes from four other places, each already in the one profile:
 *
 * 1. Currency conversion: the spread on Canadian to US dollar conversions
 *    (profile `fx`, priced by lib/fx from each brokerage's own page).
 * 2. Uninvested cash: interest the cash sitting in the account doesn't earn
 *    against the savings rate the person already has (lib/cash, profile
 *    `idleCash.savingsRate`, plus the new `brokerage.cash` and `cashRate`).
 * 3. Fund fees (MER): the investment fee check in lib/networth (profile `assets`).
 * 4. Account fees: what the person typed on their accounts, or else the
 *    brokerage's own published account fee rule.
 *
 * Nothing here suggests switching or buying anything: it states what the
 * person's own setup costs. Published figures were read on each brokerage's
 * own pricing page on Dec 22, 2026 (BROKERAGE_CHECKED_ON).
 */
import { BROKERAGES as FX_BROKERAGES, rateFor } from "../fx/engine";
import { idleCashCost } from "../cash/engine";
import { feeCheck, INVESTMENT_KINDS, type Asset } from "../networth/engine";
import type { ProvinceCode } from "../tax/provinces";

export const BROKERAGE_CHECKED_ON = "2026-12-22";

export const BROKERAGE_IDS = ["wealthsimpleCad", "wealthsimpleUsd", "questrade", "rbc", "nbdb", "cibc", "td"] as const;
export type BrokerageId = (typeof BROKERAGE_IDS)[number];

export interface AccountFeeRule {
  /** Dollars a year. 0 when the page says there is no account fee. */
  yearly: number;
  /** Charged only while the accounts there total less than this (0: always charged). */
  under: number;
  /** True when the page says "or less" rather than "less than". */
  orLess?: boolean;
  /** The page lists sales tax on top. */
  plusTax?: boolean;
}

export interface BrokerageInfo {
  id: BrokerageId;
  name: string;
  /** The lib/fx entry with this brokerage's conversion rate, or null when its page doesn't show one. */
  fxId: string | null;
  /** Account fee as the page states it, or null when the page wasn't read. */
  accountFee: AccountFeeRule | null;
  /** Interest paid on uninvested Canadian-dollar cash, in percent, or null when the page wasn't read. */
  cashRate: number | null;
  /** The brokerage's own fee page these figures come from. */
  source: string;
}

/** Each brokerage's own pricing page, read Dec 22, 2026. */
export const BROKERAGE_INFO: BrokerageInfo[] = [
  {
    // "Account Opening $0", "Inactive account $0"; no account fee listed for trade accounts.
    id: "wealthsimpleCad",
    name: "Wealthsimple (CAD account)",
    fxId: "wealthsimpleCad",
    accountFee: { yearly: 0, under: 0 },
    cashRate: null,
    source: "https://www.wealthsimple.com/en-ca/legal/fees/trade",
  },
  {
    // "USD Account Fee: $10 + applicable tax per month".
    id: "wealthsimpleUsd",
    name: "Wealthsimple (USD account)",
    fxId: "wealthsimpleUsd",
    accountFee: { yearly: 120, under: 0, plusTax: true },
    cashRate: null,
    source: "https://www.wealthsimple.com/en-ca/legal/fees/trade",
  },
  {
    // "No annual account fees", "No inactivity fees" (Questrade pricing page).
    id: "questrade",
    name: "Questrade",
    fxId: "questrade",
    accountFee: { yearly: 0, under: 0 },
    cashRate: null,
    source: "https://www.questrade.com/pricing-fees",
  },
  {
    // "$0 Account maintenance fee"; cash balances (credit) 0% in every account type.
    id: "rbc",
    name: "RBC Direct Investing",
    fxId: "rbc",
    accountFee: { yearly: 0, under: 0 },
    cashRate: 0,
    source: "https://www.rbcdirectinvesting.com/pricing/",
  },
  {
    // "Annual administration fee $100", waived with eligible assets of at least $20,000 as of May 31
    // (other waivers too); "Interest rate on credit balance (non-invested) 0%".
    id: "nbdb",
    name: "National Bank Direct Brokerage",
    fxId: "nbdb",
    accountFee: { yearly: 100, under: 20000 },
    cashRate: 0,
    source: "https://www.nbc.ca/en/direct-brokerage/pricing.html",
  },
  {
    // "When the total market balance of all your accounts is $10,000 or less: $100"; credit balances 0.00%.
    id: "cibc",
    name: "CIBC Investor's Edge",
    fxId: "cibc",
    accountFee: { yearly: 100, under: 10000, orLess: true },
    cashRate: 0,
    source: "https://www.investorsedge.cibc.com/en/pricing.html",
  },
  {
    // "For accounts with a total balance less than $15,000, you will be charged $25 quarterly maintenance fees."
    // Its currency spread tiers don't load outside a browser, so the person types their rate.
    id: "td",
    name: "TD Direct Investing",
    fxId: null,
    accountFee: { yearly: 100, under: 15000 },
    cashRate: null,
    source: "https://www.td.com/ca/en/investing/direct-investing/pricing",
  },
];

export const brokerageInfo = (id: string): BrokerageInfo | null => BROKERAGE_INFO.find((b) => b.id === id) ?? null;

/** What the person told Anna about their brokerage, kept in the profile as `brokerage`. */
export interface BrokerageSetup {
  /** A listed brokerage, "other" for one Anna doesn't list, or "" when not given. */
  id: BrokerageId | "other" | "";
  /** Cash that usually sits uninvested in the account, in dollars. */
  cash: number;
  /** The rate that cash earns, in percent, as typed ("" when not given, so a listed rate can apply; 0 is an answer). */
  cashRate: string;
}

export const EMPTY_BROKERAGE: BrokerageSetup = { id: "", cash: 0, cashRate: "" };
export const MAX_CASH_RATE = 30;

const MAX_AMOUNT = 100_000_000;
const round2 = (n: number) => Math.round(n * 100) / 100;
const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** A typed percent from 0 to `max`, or null when the field is empty or not a number. */
export function typedPct(raw: string, max = MAX_CASH_RATE): number | null {
  const s = raw.trim().replace(",", ".");
  if (s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : null;
}

/** Reads a stored brokerage answer safely; anything unknown falls back to empty. */
export function parseBrokerage(raw: unknown): BrokerageSetup {
  if (!raw || typeof raw !== "object") return EMPTY_BROKERAGE;
  const r = raw as Record<string, unknown>;
  const id = r.id === "other" || (BROKERAGE_IDS as readonly unknown[]).includes(r.id) ? (r.id as BrokerageSetup["id"]) : "";
  const cash = Number(r.cash);
  const rate = typeof r.cashRate === "string" ? r.cashRate.trim() : "";
  return {
    id,
    cash: Number.isFinite(cash) && cash > 0 ? Math.min(round2(cash), MAX_AMOUNT) : 0,
    cashRate: /^\d{0,2}([.,]\d{0,4})?$/.test(rate) && typedPct(rate) !== null ? rate : "",
  };
}

export const COST_PARTS = ["fx", "cash", "funds", "account"] as const;
export type CostPart = (typeof COST_PARTS)[number];

/** What a part still needs before it can be counted. */
export type Need = "fxYearly" | "fxRate" | "cash" | "cashRate" | "savingsRate" | "mer" | "accountFee" | "brokerage";

export interface CostLine {
  part: CostPart;
  /** Dollars a year, or null while an input is missing. */
  yearly: number | null;
  need?: Need;
  /** Figures for the sentence that shows the math. */
  detail: {
    /** fx: dollars converted a year; cash: the uninvested cash; funds: the invested balance with a fund fee; account: what the accounts total. */
    amount?: number;
    /** fx: the rate used; cash: the rate the cash earns. */
    pct?: number;
    /** cash: the savings rate the person already has. */
    savingsPct?: number;
    /** cash: the same cost after tax at the person's marginal rate. */
    afterTax?: number;
    /** Where the rate or fee came from. */
    from?: "own" | "published" | "typed";
    /** account: the published rule that was applied. */
    rule?: AccountFeeRule;
  };
}

export interface BrokerageCost {
  lines: CostLine[];
  /** Sum of the parts that could be counted. */
  total: number;
  /** How many parts could be counted, out of four. */
  counted: number;
  /** The part that costs the most, when any part costs something. */
  biggest: CostPart | null;
  brokerage: BrokerageInfo | null;
}

export interface BrokerageInputs {
  setup: BrokerageSetup;
  /** Profile `fx`: Canadian dollars converted a year, the usual conversion, and the person's own rate as typed. */
  fx: { yearly: number; size: number; own: string };
  assets: Asset[];
  /** Profile `idleCash.savingsRate`: a savings rate the person already has, in percent. */
  savingsRate: number;
  province: ProvinceCode;
  income: number;
}

function fxLine(fx: BrokerageInputs["fx"], info: BrokerageInfo | null, chosen: boolean): CostLine {
  const yearly = pos(fx.yearly);
  const own = typedPct(fx.own, 5);
  const tiers = info?.fxId ? FX_BROKERAGES.find((b) => b.id === info.fxId)?.tiers ?? null : null;
  const pct = own !== null ? own : tiers ? rateFor(tiers, pos(fx.size) || yearly) : null;
  const from = own !== null ? "own" : "published";
  if (yearly <= 0) return { part: "fx", yearly: null, need: "fxYearly", detail: {} };
  if (pct === null) return { part: "fx", yearly: null, need: chosen ? "fxRate" : "brokerage", detail: { amount: yearly } };
  return { part: "fx", yearly: round2((yearly * pct) / 100), detail: { amount: yearly, pct, from } };
}

function cashLine(inp: BrokerageInputs, info: BrokerageInfo | null): CostLine {
  const cash = pos(inp.setup.cash);
  const typed = typedPct(inp.setup.cashRate);
  const rate = typed !== null ? typed : info?.cashRate ?? null;
  const savings = pos(inp.savingsRate);
  if (cash <= 0) return { part: "cash", yearly: null, need: "cash", detail: {} };
  if (rate === null) return { part: "cash", yearly: null, need: inp.setup.id !== "" ? "cashRate" : "brokerage", detail: { amount: cash } };
  if (savings <= 0) return { part: "cash", yearly: null, need: "savingsRate", detail: { amount: cash, pct: rate } };
  const from = typed !== null ? "own" : "published";
  // The same sum as "money in the wrong bucket", with the brokerage's cash in place of chequing.
  const r = idleCashCost({ balance: cash, chequingRate: rate, savingsRate: savings }, inp.province, inp.income);
  return { part: "cash", yearly: r ? r.yearly : 0, detail: { amount: cash, pct: rate, savingsPct: savings, afterTax: r ? r.afterTax : 0, from } };
}

/** Total of the investment accounts in the profile (TFSA, RRSP, FHSA, non-registered). */
export function investedTotal(assets: Asset[]): number {
  return round2(assets.filter((a) => INVESTMENT_KINDS.includes(a.kind)).reduce((s, a) => s + pos(a.value), 0));
}

/** Whether a published account fee applies at this total. */
export function feeApplies(rule: AccountFeeRule, held: number): boolean {
  if (rule.yearly <= 0) return false;
  if (rule.under <= 0) return true;
  return rule.orLess ? held <= rule.under : held < rule.under;
}

/** What the person's brokerage setup costs a year, split by where the cost comes from. */
export function brokerageCost(inp: BrokerageInputs): BrokerageCost {
  const info = brokerageInfo(inp.setup.id);
  const fees = feeCheck(inp.assets);
  const fundYearly = fees ? round2(fees.lines.reduce((s, l) => s + l.fund, 0)) : 0;
  const typedAccount = fees ? round2(fees.lines.reduce((s, l) => s + l.account, 0)) : 0;
  const withFee = inp.assets.filter((a) => INVESTMENT_KINDS.includes(a.kind) && pos(a.feePct) > 0).reduce((s, a) => s + pos(a.value), 0);
  const held = investedTotal(inp.assets);

  const funds: CostLine = fundYearly > 0
    ? { part: "funds", yearly: fundYearly, detail: { amount: round2(withFee), pct: fees?.averagePct } }
    : { part: "funds", yearly: null, need: "mer", detail: {} };

  let account: CostLine;
  if (typedAccount > 0) {
    // What the person typed on their accounts wins over the published rule, so nothing is counted twice.
    account = { part: "account", yearly: typedAccount, detail: { from: "typed" } };
  } else if (info?.accountFee) {
    const rule = info.accountFee;
    account = { part: "account", yearly: feeApplies(rule, held) ? rule.yearly : 0, detail: { amount: held, from: "published", rule } };
  } else {
    account = { part: "account", yearly: null, need: inp.setup.id === "other" ? "accountFee" : "brokerage", detail: {} };
  }

  const lines = [fxLine(inp.fx, info, inp.setup.id !== ""), cashLine(inp, info), funds, account];
  const known = lines.filter((l) => l.yearly !== null);
  const total = round2(known.reduce((s, l) => s + (l.yearly ?? 0), 0));
  const top = known.reduce<CostLine | null>((best, l) => ((l.yearly ?? 0) > (best?.yearly ?? 0) ? l : best), null);
  return { lines, total, counted: known.length, biggest: top && (top.yearly ?? 0) > 0 ? top.part : null, brokerage: info };
}
