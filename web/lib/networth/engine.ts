/**
 * What you own and owe (Dimitri's pick, Dec 19, 2026): the person types what
 * each account and asset is worth; debts are the same list Next $1,000 uses.
 * Nothing connects to a bank. The investment fee check works out what the
 * yearly fees on those accounts cost in dollars.
 */
import type { BankId } from "../accounts/banks";
import type { Linked } from "../profile/source";

const round2 = (n: number) => Math.round(n * 100) / 100;
const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export const ASSET_KINDS = ["chequing", "savings", "tfsa", "rrsp", "fhsa", "nonRegistered", "crypto", "home", "car", "other"] as const;
export type AssetKind = (typeof ASSET_KINDS)[number];

/** Kinds that can hold funds or ETFs, so the fee fields apply. */
export const INVESTMENT_KINDS: AssetKind[] = ["tfsa", "rrsp", "fhsa", "nonRegistered"];

export const MAX_ASSETS = 30;
/** Fees above this percent a year are taken as a typo. */
export const MAX_FEE_PCT = 5;

export interface Asset {
  kind: AssetKind;
  /** The person's own name for it, like "TFSA at Questrade". */
  name: string;
  value: number;
  /** Yearly fund fee (MER), in percent; investment accounts only. */
  feePct: number;
  /** Yearly account or advice fee in dollars; investment accounts only. */
  accountFee: number;
  /** Interest earned this year, in dollars (taxable accounts). */
  interest: number;
  /** Eligible dividends received this year, in dollars (taxable accounts). */
  eligDiv: number;
  /** Other (non-eligible) dividends received this year, in dollars (taxable accounts). */
  nonEligDiv: number;
  /** Share in stocks, in percent, for the rebalance helper (investment accounts; the rest counts as bonds). */
  stocksPct: number;
  /** The bank or firm that holds it (lib/accounts/banks.ts); absent when not given. */
  bank?: BankId;
  /** Set when a connection wrote the value (lib/profile/source.ts); absent when the person typed it. */
  linked?: Linked;
}

export interface NetWorth {
  own: number;
  owe: number;
  net: number;
  byKind: { kind: AssetKind; value: number }[];
}

/** Net worth from the assets and the debts' balances. */
export function netWorth(assets: Asset[], debts: { balance: number }[]): NetWorth {
  const totals = new Map<AssetKind, number>();
  for (const a of assets) totals.set(a.kind, (totals.get(a.kind) ?? 0) + pos(a.value));
  const own = round2([...totals.values()].reduce((s, v) => s + v, 0));
  const owe = round2(debts.reduce((s, d) => s + pos(d.balance), 0));
  const byKind = ASSET_KINDS.filter((k) => (totals.get(k) ?? 0) > 0).map((kind) => ({ kind, value: round2(totals.get(kind)!) }));
  return { own, owe, net: round2(own - owe), byKind };
}

export interface FeeLine {
  index: number;
  fund: number;
  account: number;
  total: number;
}

export interface FeeCheck {
  yearly: number;
  /** The yearly cost times 25, at today's balances, with no growth counted. */
  over25: number;
  /** Weighted fund fee across the accounts that have one, in percent. */
  averagePct: number;
  lines: FeeLine[];
}

/** What the fees on investment accounts cost a year, or null when no fee is entered. */
export function feeCheck(assets: Asset[]): FeeCheck | null {
  const lines: FeeLine[] = [];
  let feeBase = 0;
  assets.forEach((a, index) => {
    if (!INVESTMENT_KINDS.includes(a.kind)) return;
    const fund = round2((pos(a.value) * Math.min(pos(a.feePct), MAX_FEE_PCT)) / 100);
    const account = round2(pos(a.accountFee));
    if (fund + account <= 0) return;
    if (fund > 0) feeBase += pos(a.value);
    lines.push({ index, fund, account, total: round2(fund + account) });
  });
  if (lines.length === 0) return null;
  const yearly = round2(lines.reduce((s, l) => s + l.total, 0));
  const fundTotal = lines.reduce((s, l) => s + l.fund, 0);
  return { yearly, over25: round2(yearly * 25), averagePct: feeBase > 0 ? round2((fundTotal / feeBase) * 100) : 0, lines };
}
