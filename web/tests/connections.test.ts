import { describe, expect, it } from "vitest";
import { mapAccounts, sampleProvider, spendingFrom } from "../lib/connections/engine";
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
});
