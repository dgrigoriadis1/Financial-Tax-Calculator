import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { connectionChange, mapAccounts, sampleProvider } from "../lib/connections/engine";
import { en, fr } from "../lib/i18n/dictionaries";
import { EMPTY_PROFILE, parseProfile } from "../lib/profile/schema";
import { debtsSource, linkedSchema, sourceOf, sourceText, TYPED, worthSource } from "../lib/profile/source";
import { formatDay, formatMoney } from "../lib/ui/money";

// Dimitri, Dec 21, 2026: "everything is interconnected to one central source of truth, meaning numbers that are
// automatically pulled by API or by manual entry, all pulled back to one living financial profile". Each headline
// figure says where it came from: entered by the person, or written by a linked account.

const asset = { kind: "tfsa", name: "My TFSA", value: 1000, feePct: 0, accountFee: 0, interest: 0, eligDiv: 0, nonEligDiv: 0, stocksPct: 0 };

describe("where a figure came from", () => {
  it("typed figures say so; linked ones name the account and the day", () => {
    expect(sourceOf([{}, {}])).toEqual(TYPED);
    expect(sourceOf([])).toEqual(TYPED);
    const one = { linked: { from: "RBC chequing", at: "2026-12-20T10:00:00Z" } };
    expect(sourceOf([one])).toEqual({ kind: "linked", from: "RBC chequing", at: "2026-12-20T10:00:00Z" });
    expect(sourceOf([one, { linked: { from: "Questrade TFSA", at: "2026-12-21" } }])).toEqual({ kind: "linkedMany", count: 2, at: "2026-12-21" });
    expect(sourceOf([one, {}])).toEqual({ kind: "mixed", at: "2026-12-20T10:00:00Z" });
  });

  it("writes the line in English and French, with no dots between words", () => {
    expect(sourceText(en.figure, TYPED, "en")).toBe("From your profile, entered by you");
    expect(sourceText(fr.figure, TYPED, "fr")).toBe("Tiré de votre profil, saisi par vous");
    const linked = { kind: "linked", from: "RBC chequing", at: "2026-12-20" } as const;
    expect(sourceText(en.figure, linked, "en")).toBe("From RBC chequing, linked, updated Dec 20, 2026");
    expect(sourceText(fr.figure, linked, "fr")).toMatch(/^Tiré de RBC chequing, compte lié, mis à jour le 20 déc\.? 2026$/);
    expect(formatDay("not a day", "en")).toBe("");
  });

  it("net worth counts only accounts with a value and debts with a balance", () => {
    const linked = { linked: { from: "Bank", at: "2026-12-20" } };
    expect(worthSource([{ value: 0, ...linked }, { value: 5 }], [])).toEqual(TYPED);
    expect(debtsSource([{ balance: 0 }, { balance: 9, ...linked }]).kind).toBe("linked");
  });

  it("one money format: whole Canadian dollars in the page's language", () => {
    expect(formatMoney(1234.56, "en")).toBe("$1,235");
    expect(formatMoney(1234.56, "fr").replace(/\s/g, " ")).toBe("1 235 $");
  });
});

describe("linked figures in the one profile", () => {
  it("profiles saved before the mark load as before, with no mark", () => {
    const p = parseProfile({ assets: [asset], debts: [{ kind: "card", balance: 300, rate: 19.99 }] });
    expect("linked" in p.assets[0]).toBe(false);
    expect("linked" in p.debts[0]).toBe(false);
  });

  it("keeps a good mark and drops a broken one without losing the entry", () => {
    const p = parseProfile({
      assets: [
        { ...asset, linked: { from: "<b>RBC</b> TFSA", at: "2026-12-20T10:00:00Z" } },
        { ...asset, name: "Other", linked: { from: "x", at: "yesterday" } },
        { ...asset, name: "Empty", linked: { from: "  ", at: "2026-12-20" } },
      ],
    });
    expect(p.assets).toHaveLength(3);
    expect(p.assets[0].linked).toEqual({ from: "bRBC/b TFSA", at: "2026-12-20T10:00:00Z" });
    expect("linked" in p.assets[1]).toBe(false);
    expect("linked" in p.assets[2]).toBe(false);
    expect(linkedSchema.parse(42)).toBeUndefined();
  });

  it("a connection marks what it writes with the account and when it was read", async () => {
    const data = await sampleProvider.fetch();
    const before = parseProfile({ assets: [{ ...asset, name: "sample tfsa", value: 100, feePct: 0.25 }] });
    const change = connectionChange(before, mapAccounts(data.accounts, data.fetchedAt));
    expect(change.assets[0]).toMatchObject({ name: "sample tfsa", value: 18500, feePct: 0.25, linked: { from: "Sample TFSA", at: data.fetchedAt } });
    expect(change.debts[0].linked).toEqual({ from: "Sample credit card", at: data.fetchedAt });
    // Saved and read back, the marks stay.
    const after = parseProfile({ ...EMPTY_PROFILE, ...change });
    expect(sourceOf(after.assets)).toEqual({ kind: "linkedMany", count: 2, at: data.fetchedAt });
    // Without a read time (the sample page), nothing is marked.
    expect(mapAccounts(data.accounts).assets.every((a) => !("linked" in a))).toBe(true);
  });

  it("typing over a linked figure makes it the person's own again", () => {
    for (const f of ["app/net-worth/NetWorthView.tsx", "components/DebtsEditor.tsx"]) {
      const src = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
      expect(src, f).toMatch(/linked: undefined/);
      expect(src, f).toMatch(/withLinked\(/);
    }
  });
});

describe("headline figures use the shared Figure", () => {
  it.each([
    "app/dashboard/DashboardView.tsx", "app/check/MoneyCheck.tsx", "app/net-worth/NetWorthView.tsx",
    "app/budget/LivingBudget.tsx", "app/tools/tax-calculator/TaxCalculator.tsx",
  ])("%s", (f) => {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    expect(src).toMatch(/<Figure /);
    // One money format everywhere (lib/ui/money.ts), not a page's own.
    expect(src).not.toMatch(/style: "currency"/);
  });
});
