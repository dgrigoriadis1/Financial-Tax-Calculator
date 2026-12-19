/**
 * Rebalance helper (Dimitri's pick, Dec 19, 2026): the person's target mix of
 * stocks, bonds and cash against what their accounts hold, and how to split
 * new money to move toward the target without selling anything. Asset classes
 * only; Anna names no fund or product.
 */
import type { Asset } from "./engine";
import { INVESTMENT_KINDS } from "./engine";

export const MIX_CLASSES = ["stocks", "bonds", "cash"] as const;
export type MixClass = (typeof MIX_CLASSES)[number];
export type Mix = Record<MixClass, number>;

export const EMPTY_MIX: Mix = { stocks: 0, bonds: 0, cash: 0 };

const round2 = (n: number) => Math.round(n * 100) / 100;
const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** Dollars in each class: investment accounts split by their stock percent (the rest bonds), chequing and savings as cash. Home, car, crypto and other are left out. */
export function actualMix(assets: Asset[]): Mix {
  const m = { stocks: 0, bonds: 0, cash: 0 };
  for (const a of assets) {
    const v = pos(a.value);
    if (a.kind === "chequing" || a.kind === "savings") m.cash += v;
    else if (INVESTMENT_KINDS.includes(a.kind)) {
      const s = Math.min(100, pos(a.stocksPct)) / 100;
      m.stocks += v * s;
      m.bonds += v * (1 - s);
    }
  }
  return { stocks: round2(m.stocks), bonds: round2(m.bonds), cash: round2(m.cash) };
}

/** True when the target's three percents add up to 100. */
export const targetAddsUp = (t: Mix) => Math.abs(t.stocks + t.bonds + t.cash - 100) < 0.01;

/**
 * How to split `amount` of new money across the classes to get as close to the
 * target as possible without selling: fill what each class is short of its
 * target share of the new total, in proportion; anything left goes by the target.
 */
export function splitNewMoney(actual: Mix, target: Mix, amount: number): Mix {
  const add = pos(amount);
  if (add <= 0 || !targetAddsUp(target)) return { ...EMPTY_MIX };
  const total = actual.stocks + actual.bonds + actual.cash + add;
  const short = Object.fromEntries(MIX_CLASSES.map((c) => [c, Math.max(0, (target[c] / 100) * total - actual[c])])) as Mix;
  const shortSum = short.stocks + short.bonds + short.cash;
  const out = { ...EMPTY_MIX };
  if (shortSum >= add) {
    for (const c of MIX_CLASSES) out[c] = (short[c] / shortSum) * add;
  } else {
    const rest = add - shortSum;
    for (const c of MIX_CLASSES) out[c] = short[c] + (target[c] / 100) * rest;
  }
  return { stocks: round2(out.stocks), bonds: round2(out.bonds), cash: round2(out.cash) };
}

/** Each class as a percent of the three together. */
export function mixPercents(m: Mix): Mix {
  const total = m.stocks + m.bonds + m.cash;
  if (total <= 0) return { ...EMPTY_MIX };
  return { stocks: round2((m.stocks / total) * 100), bonds: round2((m.bonds / total) * 100), cash: round2((m.cash / total) * 100) };
}
