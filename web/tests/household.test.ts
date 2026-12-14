import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildPlan } from "../lib/budget/engine";
import { EMPTY_BUDGET } from "../lib/budget/schema";
import { cleanForSave, customSplitAddsUp, feedProfile, myShared, parseShared, shareOf, withShared, type SharedData } from "../lib/household/schema";

const A = "00000000-0000-4000-8000-0000000000a1";
const B = "00000000-0000-4000-8000-0000000000b2";
const C = "00000000-0000-4000-8000-0000000000c3";

const data: SharedData = {
  bills: [
    { id: "rent", name: "Rent", amount: 2000, every: "month", day: 1, month: 1 },
    { id: "ins", name: "Home insurance", amount: 600, every: "year", day: 15, month: 3 },
  ],
  planned: [{ id: "trip", name: "Trip", amount: 3000, date: "2027-07-01", yearly: false, kind: "trip" }],
  split: "equal",
  shares: {},
};

describe("shared budget", () => {
  it("splits equally between members", () => {
    expect(shareOf(data, [A, B], A)).toBe(0.5);
    expect(shareOf(data, [A, B, C], C)).toBeCloseTo(1 / 3);
    expect(shareOf(data, [A, B], C)).toBe(0);
  });

  it("uses a custom split only when it adds up to 100", () => {
    const custom = { ...data, split: "custom" as const, shares: { [A]: 60, [B]: 40 } };
    expect(customSplitAddsUp(custom, [A, B])).toBe(true);
    expect(shareOf(custom, [A, B], A)).toBe(0.6);
    const half = { ...custom, shares: { [A]: 60 } };
    expect(shareOf(half, [A, B], B)).toBe(0.5);
  });

  it("gives each member their part of every shared item", () => {
    const mine = myShared(data, [A, B], A)!;
    expect(mine.bills.map((b) => [b.id, b.amount])).toEqual([["srent", 1000], ["sins", 300]]);
    expect(mine.planned[0].amount).toBe(1500);
    expect(mine.monthly).toBe(1025);
  });

  it("adds the share to the person's own budget without touching their items", () => {
    const own = { ...EMPTY_BUDGET, bills: [{ id: "phone", name: "Phone", amount: 60, every: "month" as const, day: 5, month: 1 }] };
    const merged = withShared(own, myShared(data, [A, B], A));
    expect(merged.bills.map((b) => b.id)).toEqual(["phone", "srent", "sins"]);
    expect(own.bills).toHaveLength(1);
    expect(withShared(own, null)).toBe(own);
    const plan = buildPlan({ province: "ON", income: 70000, spend: {}, budget: { ...merged, nextPayday: "2026-12-18" } }, "2026-12-14");
    expect(plan.comingUp.some((o) => o.name === "Rent" && o.amount === 1000)).toBe(true);
  });

  it("cleans what's saved: bad items dropped, shares kept only for members", () => {
    const raw = {
      bills: [{ id: "ok", name: "Hydro <b>", amount: 90, every: "month", day: 3, month: 1 }, { id: "BAD ID", name: "x", amount: 1 }],
      planned: "nope",
      split: "custom",
      shares: { [A]: 50, [B]: 50, [C]: 10, "not-a-user": 20 },
      extra: "dropped",
    };
    const clean = cleanForSave(raw, [A, B]);
    expect(clean.bills).toEqual([{ id: "ok", name: "Hydro b", amount: 90, every: "month", day: 3, month: 1 }]);
    expect(clean.planned).toEqual([]);
    expect(clean.shares).toEqual({ [A]: 50, [B]: 50 });
    expect(Object.keys(clean)).toEqual(["bills", "planned", "split", "shares"]);
    expect(parseShared(null)).toEqual({ bills: [], planned: [], split: "equal", shares: {} });
  });

  it("keeps the database rules: invites hashed, members only, at most 4", () => {
    const sql = readFileSync(new URL("../../supabase/migrations/20261214090000_households.sql", import.meta.url), "utf8");
    expect(sql).toMatch(/sha256\(convert_to\(raw_token, 'UTF8'\)\)/);
    expect(sql).not.toMatch(/^\s+token text/m);
    expect(sql).toMatch(/>= 4 then/);
    expect(sql).toMatch(/grant update \(nickname\) on public\.household_members to authenticated;/);
    expect(sql).not.toMatch(/to anon;/);
  });
});

describe("calendar feed with a shared budget", () => {
  const details = { province: "ON", income: 70000, budget: { nextPayday: "2026-12-18", bills: [{ id: "phone", name: "Phone", amount: 60, every: "month", day: 5, month: 1 }] } };

  it("adds the owner's share to their budget", () => {
    const p = feedProfile({ details, me: A, members: [A, B], shared: data });
    expect(p.budget.bills.map((b) => [b.id, b.amount])).toEqual([["phone", 60], ["srent", 1000], ["sins", 300]]);
  });

  it("uses only the owner's own items without a household", () => {
    const p = feedProfile({ details, me: A, members: [], shared: null });
    expect(p.budget.bills.map((b) => b.id)).toEqual(["phone"]);
  });

  it("ignores a share for someone who isn't a member", () => {
    const p = feedProfile({ details, me: C, members: [A, B], shared: data });
    expect(p.budget.bills.map((b) => b.id)).toEqual(["phone"]);
    expect(feedProfile(null).income).toBe(0);
  });
});
