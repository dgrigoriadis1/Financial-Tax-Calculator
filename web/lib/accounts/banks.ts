/**
 * Banks, their relationship tiers and the chequing plans that take money off
 * a credit card's annual fee (idea 55, Dec 24, 2026). Pure data and pure
 * functions, no React, no network.
 *
 * Every figure comes from the bank's own page, with its link and the day it
 * was read (docs/SOURCES.md). The data steward re-checks these each month and
 * after any "upcoming changes" notice. Facts only: Anna shows what a plan or
 * tier gives, never which one to pick.
 */

import type { Asset, AssetKind } from "../networth/engine";

export const BANK_IDS = [
  "cibc",
  "rbc",
  "td",
  "scotiabank",
  "bmo",
  "national",
  "desjardins",
  "tangerine",
  "eq",
  "simplii",
  "wealthsimple",
  "questrade",
  "other",
] as const;
export type BankId = (typeof BANK_IDS)[number];

/** The issuer name the card table uses for each bank that issues cards here. */
export const CARD_ISSUER: Partial<Record<BankId, string>> = {
  cibc: "CIBC",
  rbc: "RBC",
  td: "TD",
  scotiabank: "Scotiabank",
  bmo: "BMO",
  national: "National Bank",
  desjardins: "Desjardins",
  tangerine: "Tangerine",
  simplii: "Simplii Financial",
};

/** A rebate on a card's annual fee. `upTo` null means the whole fee. */
export interface CardRebate {
  cardIds: readonly string[];
  upTo: number | null;
  /** Extra condition the bank sets, as a key into the dictionary's bank notes. */
  condition?: "bmoSpend" | "scotiaSpend";
  /** True when the bank gives it once, after the plan is opened, not every year. */
  once?: boolean;
}

export interface BankPlan {
  id: string;
  bank: BankId;
  /** The plan's own name, as the bank writes it. */
  name: string;
  monthlyFee: number;
  /** Daily balance in the plan's account that waives the monthly fee, if there is one. */
  waiveBalance: number | null;
  /** Balance across the bank's eligible accounts that waives the fee, if there is one. */
  waiveRelationship: number | null;
  rebates: readonly CardRebate[];
  /** A dated change the bank has announced to the daily balance that waives the fee. */
  waiveChange?: { from: string; amount: number };
  /** Commission-free trades a year at the bank's own brokerage. */
  freeTrades?: number;
  /** A further fact the bank states, as a key into the dictionary's plan notes. */
  note?: "rbcValue" | "nbcDiscount" | "nbcConnected";
  sourceUrl: string;
  checkedOn: string;
}

export interface BankTier {
  bank: BankId;
  /** 1, 2, 3 in the bank's own numbering. */
  level: number;
  /** Lowest average monthly eligible balance for the tier. */
  min: number;
  /** Monthly chequing fee in this tier; null when it is waived. */
  monthlyFee: number | null;
  /**
   * Card fee rebate in this tier. Until `choiceFrom` it applies by itself; from
   * that day it is one of the benefits the person picks each year, in place of others.
   */
  cardRebate: { upTo: number; cardIds: readonly string[]; lastDay: string | null; choiceFrom: string | null } | null;
  sourceUrl: string;
  checkedOn: string;
}

const CIBC_TIERS_URL = "https://www.cibc.com/en/personal-banking/bank-accounts/chequing-accounts/smart-account/tiered-banking.html";
// CIBC's eligible cards that Anna's card table carries (the page lists more).
const CIBC_CARDS = ["cibc-aventura-vi", "cibc-aeroplan-vi", "cibc-dividend-vi"] as const;
/**
 * From Jan 1, 2027 CIBC stops applying the tier card fee rebate by itself. It becomes
 * a choice in CIBC Smart Benefits, picked each December in place of other benefits
 * (CIBC's notice of changes for January 2027 and its Smart Benefits page, read Dec 24, 2026).
 */
export const CIBC_CHOICE_FROM = "2027-01-01";
/** The id the person ticks when they picked the card fee refund in CIBC Smart Benefits. */
export const CIBC_CARD_CHOICE = "cibc-smart-benefits-card";
export const CIBC_BENEFITS_URL = "https://www.cibc.com/en/personal-banking/bank-accounts/chequing-accounts/smart-account/smart-benefits.html";

export const BANK_TIERS: readonly BankTier[] = [
  { bank: "cibc", level: 1, min: 0, monthlyFee: 16.95, cardRebate: null, sourceUrl: CIBC_TIERS_URL, checkedOn: "2026-12-24" },
  { bank: "cibc", level: 2, min: 40_000, monthlyFee: null, cardRebate: { upTo: 50, cardIds: CIBC_CARDS, lastDay: null, choiceFrom: CIBC_CHOICE_FROM }, sourceUrl: CIBC_TIERS_URL, checkedOn: "2026-12-24" },
  { bank: "cibc", level: 3, min: 100_000, monthlyFee: null, cardRebate: { upTo: 139, cardIds: CIBC_CARDS, lastDay: null, choiceFrom: CIBC_CHOICE_FROM }, sourceUrl: CIBC_TIERS_URL, checkedOn: "2026-12-24" },
];

/** CIBC Tier 1's fee from Jan 1, 2027, per the same page. */
export const CIBC_TIER1_FEE_2027 = { from: "2027-01-01", monthlyFee: 17.95 } as const;
/** CIBC Tier 1 waives the fee with this end-of-day balance every day of the month. */
export const CIBC_TIER1_WAIVE = 4_000;

/**
 * Account kinds CIBC counts toward a tier: chequing, savings, CIBC GICs and
 * CIBC investment accounts and funds (registered or not). Homes, cars and
 * crypto never count.
 */
export const CIBC_TIER_KINDS: readonly AssetKind[] = ["chequing", "savings", "tfsa", "rrsp", "fhsa", "nonRegistered"];

export const BANK_PLANS: readonly BankPlan[] = [
  {
    id: "rbc-vip",
    bank: "rbc",
    name: "RBC VIP Banking",
    monthlyFee: 30,
    waiveBalance: null,
    waiveRelationship: null,
    rebates: [{ cardIds: ["rbc-avion-vi", "rbc-ion-plus", "rbc-cash-back-preferred-we"], upTo: null }],
    note: "rbcValue",
    sourceUrl: "https://www.rbcroyalbank.com/bank-accounts/chequing-accounts/vip-banking.html",
    checkedOn: "2026-12-24",
  },
  {
    id: "td-all-inclusive",
    bank: "td",
    name: "TD All-Inclusive Banking Plan",
    monthlyFee: 30.95,
    waiveBalance: 6_000,
    waiveRelationship: null,
    rebates: [{ cardIds: ["td-aeroplan-vi", "td-aeroplan-platinum", "td-cash-back-vi"], upTo: 139 }],
    sourceUrl: "https://www.td.com/ca/en/personal-banking/products/bank-accounts/browse-all-bank-accounts",
    checkedOn: "2026-12-24",
  },
  {
    id: "scotia-ultimate",
    bank: "scotiabank",
    name: "Scotiabank Ultimate Package",
    monthlyFee: 30.95,
    waiveBalance: 6_000,
    waiveRelationship: 100_000,
    rebates: [{ cardIds: ["scotia-gold-amex", "scotia-passport-vi", "scotia-momentum-vi"], upTo: 150 }],
    freeTrades: 100,
    sourceUrl: "https://www.scotiabank.com/ca/en/personal/bank-accounts/chequing-accounts/ultimate-package.html",
    checkedOn: "2026-12-24",
  },
  {
    // $40 a year from the first card anniversary after June 22, 2026, with $15,000 of purchases;
    // 50 free Scotia iTRADE trades a year from Sept 1, 2026 (Scotiabank's account changes page).
    id: "scotia-preferred",
    bank: "scotiabank",
    name: "Scotiabank Preferred Package",
    monthlyFee: 16.95,
    waiveBalance: 4_000,
    waiveRelationship: null,
    rebates: [{ cardIds: ["scotia-gold-amex", "scotia-passport-vi", "scotia-momentum-vi"], upTo: 40, condition: "scotiaSpend" }],
    freeTrades: 50,
    sourceUrl: "https://www.scotiabank.com/ca/en/personal/bank-accounts/changes-to-account-services.html",
    checkedOn: "2026-12-24",
  },
  {
    id: "bmo-premium",
    bank: "bmo",
    name: "BMO Premium Plan",
    monthlyFee: 30.95,
    waiveBalance: 6_000,
    waiveRelationship: null,
    rebates: [{ cardIds: ["bmo-blue-rewards-we", "bmo-cashback-we", "bmo-eclipse-vi"], upTo: null, condition: "bmoSpend" }],
    // BMO's notice of changes for February 2027, read Dec 24, 2026.
    waiveChange: { from: "2027-02-01", amount: 7_000 },
    sourceUrl: "https://www.bmo.com/assets/pdfs/edb-premium-cc-rebate-en.pdf",
    checkedOn: "2026-12-24",
  },
  {
    // Ages 25 to 59 ($13 at 18 to 24, $23.95 at 60 and over). A one-time discount of up to
    // $150 for new holders of an eligible Mastercard, and $10 a month off the plan with a
    // Platinum, World or World Elite card.
    id: "nbc-total",
    bank: "national",
    name: "National Bank The Total",
    monthlyFee: 28.95,
    waiveBalance: 6_000,
    waiveRelationship: null,
    rebates: [{ cardIds: ["nbc-echo-cashback", "nbc-platinum", "nbc-world-elite"], upTo: 150, once: true }],
    note: "nbcDiscount",
    sourceUrl: "https://www.nbc.ca/personal/accounts/chequing/total.html",
    checkedOn: "2026-12-25",
  },
  {
    // Ages 25 to 59 ($10.95 at 60 and over, free under 25). A one-time $30 for new holders of
    // an eligible Mastercard, and $5 a month off the plan with a Platinum, World or World Elite
    // card (National Bank's page, read Dec 25, 2026). The Minimalist ($3.95) has no card perk.
    id: "nbc-connected",
    bank: "national",
    name: "National Bank The Connected",
    monthlyFee: 15.95,
    waiveBalance: 4_500,
    waiveRelationship: null,
    rebates: [{ cardIds: ["nbc-echo-cashback", "nbc-platinum", "nbc-world-elite"], upTo: 30, once: true }],
    note: "nbcConnected",
    sourceUrl: "https://www.nbc.ca/personal/accounts/chequing/connected.html",
    checkedOn: "2026-12-25",
  },
  // Desjardins everyday account plans: the fee is waived when the balance stays at or above the
  // amount all month. No plan takes anything off a Desjardins card fee; members pay less only for
  // the Odyssey Visa Infinite Privilege, which Anna's card table doesn't carry (Desjardins' everyday
  // account and card pages, read Dec 25, 2026).
  ...([
    ["desjardins-basic", "Desjardins Basic plan", 3.95, 1_500],
    ["desjardins-intermediate", "Desjardins Intermediate plan", 10.95, 3_000],
    ["desjardins-unlimited", "Desjardins Unlimited plan", 15.95, 4_000],
    ["desjardins-unlimited-plus", "Desjardins Unlimited Plus plan", 23.95, 5_000],
  ] as const).map(([id, name, monthlyFee, waiveBalance]): BankPlan => ({
    id,
    bank: "desjardins",
    name,
    monthlyFee,
    waiveBalance,
    waiveRelationship: null,
    rebates: [],
    sourceUrl: "https://www.desjardins.com/en/accounts-services/everyday-account.html",
    checkedOn: "2026-12-25",
  })),
];

export const PLAN_IDS = [...BANK_PLANS.map((p) => p.id), CIBC_CARD_CHOICE];

/** The daily balance that waives a plan's fee on `today`, after any change the bank announced. */
export const waiveOn = (p: BankPlan, today: string) =>
  p.waiveChange && today >= p.waiveChange.from ? p.waiveChange.amount : p.waiveBalance;



/** Where a rebate comes from, for one card. */
export interface CardPerk {
  bank: BankId;
  /** The plan's id, or "tier-N" for a relationship tier. */
  source: string;
  /** The plan's own name, or null for a tier (the dictionary names tiers). */
  planName: string | null;
  tierLevel: number | null;
  /** Dollars off this card's fee, already capped at the fee. */
  amount: number;
  /** Last day of the rebate, when the bank has set one. */
  lastDay: string | null;
  monthlyFee: number | null;
  waiveBalance: number | null;
  waiveRelationship: number | null;
  condition?: CardRebate["condition"];
  once?: boolean;
  /** For a tier: the day it becomes a benefit the person picks, in place of others. */
  choiceFrom: string | null;
  sourceUrl: string;
  checkedOn: string;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** True when a rebate's last day has not passed on `today` (YYYY-MM-DD). */
export const stillOn = (lastDay: string | null, today: string) => lastDay === null || today <= lastDay;

/** Every plan and tier that takes money off this card's fee on `today`. */
export function cardPerks(cardId: string, annualFee: number, today: string): CardPerk[] {
  const fee = pos(annualFee);
  if (fee === 0) return [];
  const out: CardPerk[] = [];
  for (const p of BANK_PLANS) {
    const r = p.rebates.find((x) => x.cardIds.includes(cardId));
    if (!r) continue;
    out.push({
      bank: p.bank,
      source: p.id,
      planName: p.name,
      tierLevel: null,
      amount: round2(r.upTo === null ? fee : Math.min(fee, r.upTo)),
      lastDay: null,
      monthlyFee: p.monthlyFee,
      waiveBalance: waiveOn(p, today),
      waiveRelationship: p.waiveRelationship,
      condition: r.condition,
      once: r.once,
      choiceFrom: null,
      sourceUrl: p.sourceUrl,
      checkedOn: p.checkedOn,
    });
  }
  for (const t of BANK_TIERS) {
    const r = t.cardRebate;
    if (!r || !r.cardIds.includes(cardId) || !stillOn(r.lastDay, today)) continue;
    out.push({
      bank: t.bank,
      source: `tier-${t.level}`,
      planName: null,
      tierLevel: t.level,
      amount: round2(Math.min(fee, r.upTo)),
      lastDay: r.lastDay,
      monthlyFee: t.monthlyFee,
      waiveBalance: null,
      waiveRelationship: null,
      choiceFrom: r.choiceFrom,
      sourceUrl: t.sourceUrl,
      checkedOn: t.checkedOn,
    });
  }
  return out;
}

export interface TierStatus {
  bank: BankId;
  eligible: number;
  tier: BankTier;
  next: BankTier | null;
  /** Dollars more in eligible balances to reach the next tier; 0 at the top. */
  gap: number;
}

/** The tier a bank's eligible balances reach, and how far the next one is. Null for banks without tiers. */
export function tierStatus(bank: BankId, assets: readonly Asset[]): TierStatus | null {
  const tiers = BANK_TIERS.filter((t) => t.bank === bank).sort((a, b) => a.min - b.min);
  if (tiers.length === 0) return null;
  const eligible = round2(
    assets.filter((a) => a.bank === bank && CIBC_TIER_KINDS.includes(a.kind)).reduce((s, a) => s + pos(a.value), 0),
  );
  let i = 0;
  while (i + 1 < tiers.length && eligible >= tiers[i + 1].min) i++;
  const next = tiers[i + 1] ?? null;
  return { bank, eligible, tier: tiers[i], next, gap: next ? round2(next.min - eligible) : 0 };
}

export interface BankGroup {
  bank: BankId | "";
  accounts: { index: number; asset: Asset }[];
  total: number;
  /** Yearly fund fees (MER on the balance) plus yearly account fees, in dollars. */
  yearlyFees: number;
  /** The person's card, when this bank issues it, with its annual fee. */
  card: { id: string; annualFee: number } | null;
}

/**
 * Every account grouped by the bank that holds it, with what each bank costs
 * a year. Accounts without a bank come last, under "".
 */
export function accountsByBank(assets: readonly Asset[], card: { id: string; issuer: string; annualFee: number } | null): BankGroup[] {
  const groups = new Map<BankId | "", BankGroup>();
  const group = (bank: BankId | "") => {
    let g = groups.get(bank);
    if (!g) {
      g = { bank, accounts: [], total: 0, yearlyFees: 0, card: null };
      groups.set(bank, g);
    }
    return g;
  };
  assets.forEach((asset, index) => {
    const g = group(asset.bank ?? "");
    g.accounts.push({ index, asset });
    g.total = round2(g.total + pos(asset.value));
    g.yearlyFees = round2(g.yearlyFees + (pos(asset.value) * pos(asset.feePct)) / 100 + pos(asset.accountFee));
  });
  if (card) {
    const bank = BANK_IDS.find((b) => CARD_ISSUER[b] === card.issuer);
    if (bank) group(bank).card = { id: card.id, annualFee: pos(card.annualFee) };
  }
  const order = (b: BankId | "") => (b === "" ? BANK_IDS.length : BANK_IDS.indexOf(b));
  return [...groups.values()].sort((a, b) => order(a.bank) - order(b.bank));
}

/**
 * The yearly rebate the person gets on this card from a plan they hold or a tier
 * they reach, best first. A one-time discount is not yearly, and a tier rebate
 * that has become a choice counts only when they say they picked it.
 */
export function heldPerk(perks: readonly CardPerk[], held: readonly string[], tiers: readonly TierStatus[], today: string): CardPerk | null {
  const tierHeld = (p: CardPerk) =>
    p.tierLevel !== null &&
    tiers.some((t) => t.bank === p.bank && t.tier.level === p.tierLevel) &&
    (p.choiceFrom === null || today < p.choiceFrom || held.includes(CIBC_CARD_CHOICE));
  const mine = perks.filter((p) => !p.once && (held.includes(p.source) || tierHeld(p)));
  return mine.sort((a, b) => b.amount - a.amount)[0] ?? null;
}
