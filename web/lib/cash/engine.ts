/**
 * Two money checks Dimitri added Dec 19, 2026 ("Add both"):
 *
 * 1. Money in the wrong bucket: cash left in chequing earns the chequing
 *    rate instead of the savings rate the person already has. The rates are
 *    the ones the person types; Anna shows no bank's rate here.
 * 2. Where your paycheque lands: perks some banks give for a monthly direct
 *    deposit, and which ones the person's pay already reaches, alone or split.
 *    Each perk comes from the bank's own page, with the date it was read.
 *    Anna earns nothing from any of them.
 */
import { marginalRates } from "../tax/engine";
import type { ProvinceCode } from "../tax/provinces";
import { CURRENT_TAX_YEAR } from "../tax/years";

const round2 = (n: number) => Math.round(n * 100) / 100;
const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export interface IdleCash {
  /** What usually sits in chequing. */
  balance: number;
  /** Chequing interest rate, in percent (often 0). */
  chequingRate: number;
  /** A savings rate the person already has, in percent. */
  savingsRate: number;
}

export const EMPTY_IDLE_CASH: IdleCash = { balance: 0, chequingRate: 0, savingsRate: 0 };

export interface IdleCashResult {
  /** Interest missed in a year, before tax. */
  yearly: number;
  /** The same after income tax at the person's marginal rate (interest is taxed as income outside a TFSA). */
  afterTax: number;
  marginalRate: number;
}

/** What leaving cash in chequing costs a year, or null when there's nothing to compare. */
export function idleCashCost(cash: IdleCash, province: ProvinceCode, income: number): IdleCashResult | null {
  const balance = pos(cash.balance);
  const gap = pos(cash.savingsRate) - pos(cash.chequingRate);
  if (balance <= 0 || gap <= 0) return null;
  const yearly = round2((balance * gap) / 100);
  const marginalRate = income > 0 ? marginalRates(pos(income), province, CURRENT_TAX_YEAR).combined : 0;
  return { yearly, afterTax: round2(yearly * (1 - marginalRate)), marginalRate };
}

export type PerkId = "wealthsimplePremium" | "eqBonusRate";

export interface Perk {
  id: PerkId;
  bank: string;
  /** Direct deposits needed each month, in dollars. */
  monthlyDeposit: number;
  sourceUrl: string;
  checkedOn: string;
}

/**
 * Read Dec 19, 2026:
 * - Wealthsimple: Premium status with $4,000 or more a month in eligible
 *   direct deposits to its CAD chequing account (Wealthsimple Help Centre,
 *   "Wealthsimple Premium overview").
 * - EQ Bank: 3.00% on the Personal Account (base 1.50% plus 1.50%) with
 *   recurring direct deposits of at least $2,000 a month (EQ Bank's
 *   Personal Account page and Bonus Interest Offer terms).
 */
export const PAYCHEQUE_PERKS: Perk[] = [
  {
    id: "wealthsimplePremium",
    bank: "Wealthsimple",
    monthlyDeposit: 4000,
    sourceUrl: "https://help.wealthsimple.com/hc/en-ca/articles/360058004234-Wealthsimple-Premium-overview",
    checkedOn: "2026-12-19",
  },
  {
    id: "eqBonusRate",
    bank: "EQ Bank",
    monthlyDeposit: 2000,
    sourceUrl: "https://www.eqbank.ca/personal-banking/personal-account",
    checkedOn: "2026-12-19",
  },
];

export interface PerkCheck {
  perk: Perk;
  /** The monthly pay alone reaches it. */
  reaches: boolean;
  /** How much more a month it would take, when it doesn't. */
  short: number;
}

export interface PaychequePerks {
  monthlyPay: number;
  perks: PerkCheck[];
  /** The perks the pay can reach at the same time by splitting the deposit, largest first; empty when it reaches none. */
  together: PerkId[];
}

/** Which deposit perks a monthly take-home pay reaches, alone and split. */
export function paychequePerks(monthlyPay: number, perks: Perk[] = PAYCHEQUE_PERKS): PaychequePerks {
  const pay = round2(pos(monthlyPay));
  const checks = perks.map((perk) => ({ perk, reaches: pay >= perk.monthlyDeposit, short: round2(Math.max(0, perk.monthlyDeposit - pay)) }));
  // Splitting: take the largest deposits first while the pay covers them all.
  let left = pay;
  const together: PerkId[] = [];
  for (const p of [...perks].sort((a, b) => b.monthlyDeposit - a.monthlyDeposit)) {
    if (left >= p.monthlyDeposit) {
      together.push(p.id);
      left -= p.monthlyDeposit;
    }
  }
  return { monthlyPay: pay, perks: checks, together };
}
