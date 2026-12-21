import { describe, expect, it } from "vitest";
import { connectionChange, mapAccounts, sampleProvider, spendingFrom } from "../lib/connections/engine";
import { EMPTY_PROFILE, parseProfile } from "../lib/profile/schema";
import { summarize } from "../lib/statement/parse";

describe("connections layer", () => {
  it("turns provider accounts into assets and debts, leaving out non-CAD and RESPs with a reason", async () => {
    const data = await sampleProvider.fetch();
    const m = mapAccounts(data.accounts);
    expect(m.assets.map((a) => [a.kind, a.value])).toEqual([["chequing", 3200], ["tfsa", 18500]]);
    expect(m.debts).toEqual([{ kind: "card", balance: 1240.5, rate: 20.99 }]);
    expect(m.skipped).toEqual([{ name: "Sample US account", reason: "currency" }, { name: "Sample RESP", reason: "resp" }]);
  });

  it("keeps only Canadian-dollar money out, and leaves out payments to the person's own accounts", async () => {
    const data = await sampleProvider.fetch();
    const spend = spendingFrom(data.transactions, data.accounts.map((a) => a.name));
    expect(spend).toEqual([
      { date: "2026-12-02", description: "IGA grocery", amount: 142.37 },
      { date: "2026-12-05", description: "Shell gas", amount: 61.2 },
    ]);
    // The statement sorter reads it like an uploaded file.
    expect(summarize(spend)).not.toBeNull();
  });

  it("cleans names and caps a typo'd rate", () => {
    const m = mapAccounts([
      { id: "x", name: "<b>Line</b>", type: "line_of_credit", currency: "cad", balance: 5000, rate: 400 },
      { id: "y", name: "Odd", type: "other", currency: "CAD", balance: Number.NaN },
    ]);
    expect(m.debts).toEqual([{ kind: "line", balance: 5000, rate: 60 }]);
    expect(m.assets[0]).toMatchObject({ kind: "other", name: "Odd", value: 0 });
  });

  it("the sample is never live", () => {
    expect(sampleProvider.live).toBe(false);
  });

  it("writes what a connection pulls into the one profile, updating what's already there", async () => {
    const data = await sampleProvider.fetch();
    const before = parseProfile({
      assets: [{ kind: "tfsa", name: "sample tfsa", value: 100, feePct: 0.25, accountFee: 0, interest: 0, eligDiv: 0, nonEligDiv: 0, stocksPct: 0 }],
      debts: [{ kind: "card", balance: 300, rate: 20.99, limit: 5000 }],
    });
    const change = connectionChange(before, mapAccounts(data.accounts));
    expect(change.assets).toHaveLength(2);
    // Same account: new balance, the fee the person typed stays.
    expect(change.assets[0]).toMatchObject({ name: "sample tfsa", value: 18500, feePct: 0.25 });
    expect(change.assets[1]).toMatchObject({ name: "Sample chequing", value: 3200 });
    expect(change.debts).toEqual([{ kind: "card", balance: 1240.5, rate: 20.99, limit: 5000, statementDay: 0 }]);
    // The result is a valid profile change.
    expect(parseProfile({ ...EMPTY_PROFILE, ...change }).assets).toHaveLength(2);
  });

  it("adds two pulled debts of the same kind and rate as two debts", () => {
    const change = connectionChange(EMPTY_PROFILE, {
      assets: [],
      debts: [{ kind: "card", balance: 100, rate: 19.99 }, { kind: "card", balance: 200, rate: 19.99 }],
      skipped: [],
    });
    expect(change.debts.map((d) => d.balance)).toEqual([100, 200]);
  });
});
