/**
 * Connections layer: one shape for data from outside sources (bank and
 * brokerage aggregators, Canada's coming consumer-driven banking framework),
 * turned into what Anna already uses: net worth assets, debts, and spending
 * that the statement sorter can read.
 *
 * No real provider is connected. A real one charges per person and has its
 * own data terms, so picking one waits for Dimitri (docs/COMPLIANCE.md, gap 8).
 * Until then the only provider is a sample with made-up accounts, used to test
 * the layer end to end. The sample page writes nothing to a person's details.
 * A real connection writes what it pulls into the one shared profile through
 * `connectionChange`, never into a store of its own (backlog 28).
 */
import { MAX_ASSETS, type AssetKind, type Asset } from "../networth/engine";
import { MAX_DEBTS, type Debt, type DebtKind, type Profile } from "../profile/schema";
import type { Transaction } from "../statement/parse";
import { toLinked, withLinked } from "../profile/source";

export const ACCOUNT_TYPES = [
  "chequing", "savings", "tfsa", "rrsp", "fhsa", "resp", "investment", "crypto",
  "credit_card", "loan", "line_of_credit", "mortgage", "other",
] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export interface ProviderAccount {
  id: string;
  name: string;
  type: AccountType;
  /** ISO 4217, like CAD. */
  currency: string;
  /** What's in it, or what's owed on it, as a positive number. */
  balance: number;
  /** Yearly interest rate in percent, for debts, when the provider gives it. */
  rate?: number;
}

export interface ProviderTransaction {
  accountId: string;
  /** YYYY-MM-DD */
  date: string;
  description: string;
  /** Negative is money out, positive is money in. */
  amount: number;
  currency: string;
}

export interface ConnectionData {
  provider: string;
  /** When the provider's data was read, ISO time. */
  fetchedAt: string;
  accounts: ProviderAccount[];
  transactions: ProviderTransaction[];
}

/** What every source implements. `live` is false for the sample. */
export interface DataProvider {
  id: string;
  live: boolean;
  fetch(): Promise<ConnectionData>;
}

const ASSET_TYPE: Partial<Record<AccountType, AssetKind>> = {
  chequing: "chequing", savings: "savings", tfsa: "tfsa", rrsp: "rrsp", fhsa: "fhsa",
  investment: "nonRegistered", crypto: "crypto", other: "other",
};
const DEBT_TYPE: Partial<Record<AccountType, DebtKind>> = {
  credit_card: "card", loan: "loan", line_of_credit: "line", mortgage: "mortgage",
};

export type SkipReason = "currency" | "resp";

export interface Mapped {
  assets: Asset[];
  debts: Debt[];
  /** Accounts not brought in, and why: Anna works in Canadian dollars, and RESPs live in the account guard per child. */
  skipped: { name: string; reason: SkipReason }[];
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const clean = (s: string) => s.replace(/[<>]/g, "").trim().slice(0, 40);
const money = (n: number) => (Number.isFinite(n) ? r2(Math.abs(n)) : 0);

/**
 * Accounts as profile entries. With `fetchedAt` (a real connection's read time), each one is
 * marked as linked to its account, so its figures show "From <account>, linked, updated <when>".
 */
export function mapAccounts(accounts: ProviderAccount[], fetchedAt?: string): Mapped {
  const out: Mapped = { assets: [], debts: [], skipped: [] };
  for (const a of accounts) {
    if (a.currency.toUpperCase() !== "CAD") {
      out.skipped.push({ name: clean(a.name), reason: "currency" });
      continue;
    }
    if (a.type === "resp") {
      out.skipped.push({ name: clean(a.name), reason: "resp" });
      continue;
    }
    const debt = DEBT_TYPE[a.type];
    if (debt) {
      const rate = a.rate && Number.isFinite(a.rate) && a.rate > 0 ? r2(Math.min(a.rate, 60)) : 0;
      out.debts.push(withLinked({ kind: debt, balance: money(a.balance), rate, linked: toLinked(clean(a.name), fetchedAt) }));
      continue;
    }
    out.assets.push(withLinked({
      kind: ASSET_TYPE[a.type] ?? "other",
      name: clean(a.name),
      value: money(a.balance),
      feePct: 0, accountFee: 0, interest: 0, eligDiv: 0, nonEligDiv: 0, stocksPct: 0,
      linked: toLinked(clean(a.name), fetchedAt),
    }));
  }
  return out;
}

/**
 * The profile change for what a connection pulled: an account already in the profile
 * (same name) gets the new balance and keeps what the person typed about it (fees,
 * income), and is marked with the account and read time when `mapAccounts` had one; a debt of the same kind and rate gets the new balance; anything new is
 * added, up to the profile's limits. Spending goes through the statement sorter, where
 * the person checks categories before it changes their monthly spending.
 */
export function connectionChange(profile: Pick<Profile, "assets" | "debts">, mapped: Mapped): Pick<Profile, "assets" | "debts"> {
  const assets = [...profile.assets];
  for (const a of mapped.assets) {
    const i = assets.findIndex((x) => x.name.toLowerCase() === a.name.toLowerCase() && x.name !== "");
    if (i >= 0) assets[i] = withLinked({ ...assets[i], kind: a.kind, value: a.value, linked: a.linked ?? assets[i].linked });
    else if (assets.length < MAX_ASSETS) assets.push(a);
  }
  const debts = [...profile.debts];
  const matched = new Set<number>();
  for (const d of mapped.debts) {
    const i = debts.findIndex((x, j) => !matched.has(j) && x.kind === d.kind && x.rate === d.rate);
    if (i >= 0) {
      debts[i] = withLinked({ ...debts[i], balance: d.balance, linked: d.linked ?? debts[i].linked });
      matched.add(i);
    } else if (debts.length < MAX_DEBTS) {
      debts.push(d);
      matched.add(debts.length - 1);
    }
  }
  return { assets, debts };
}

/** Money out, in Canadian dollars, as the statement sorter reads it. Money in and transfers between the person's own accounts stay out. */
export function spendingFrom(transactions: ProviderTransaction[], ownAccountNames: string[] = []): Transaction[] {
  const own = ownAccountNames.map((n) => n.toLowerCase()).filter(Boolean);
  return transactions
    .filter((t) => t.currency.toUpperCase() === "CAD" && t.amount < 0 && /^\d{4}-\d{2}-\d{2}$/.test(t.date))
    .filter((t) => !own.some((n) => t.description.toLowerCase().includes(n)))
    .map((t) => ({ date: t.date, description: t.description.replace(/[<>]/g, "").trim().slice(0, 80), amount: r2(-t.amount) }));
}

/** A sample with made-up accounts and purchases, to test the layer end to end. Never real data. */
export const sampleProvider: DataProvider = {
  id: "sample",
  live: false,
  async fetch() {
    return {
      provider: "sample",
      fetchedAt: "2026-12-20T00:00:00Z",
      accounts: [
        { id: "a1", name: "Sample chequing", type: "chequing", currency: "CAD", balance: 3200 },
        { id: "a2", name: "Sample TFSA", type: "tfsa", currency: "CAD", balance: 18500 },
        { id: "a3", name: "Sample credit card", type: "credit_card", currency: "CAD", balance: -1240.5, rate: 20.99 },
        { id: "a4", name: "Sample US account", type: "savings", currency: "USD", balance: 900 },
        { id: "a5", name: "Sample RESP", type: "resp", currency: "CAD", balance: 6000 },
      ],
      transactions: [
        { accountId: "a1", date: "2026-12-02", description: "IGA grocery", amount: -142.37, currency: "CAD" },
        { accountId: "a1", date: "2026-12-03", description: "Payroll deposit", amount: 2600, currency: "CAD" },
        { accountId: "a3", date: "2026-12-05", description: "Shell gas", amount: -61.2, currency: "CAD" },
        { accountId: "a1", date: "2026-12-06", description: "Payment to Sample credit card", amount: -500, currency: "CAD" },
        { accountId: "a4", date: "2026-12-07", description: "US store", amount: -40, currency: "USD" },
      ],
    };
  },
};
