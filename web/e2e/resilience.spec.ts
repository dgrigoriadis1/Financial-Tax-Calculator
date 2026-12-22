import { expect, type Page } from "@playwright/test";
import { test } from "./helpers";
import { DICT, PAGES, expectNoAxeProblems, useLocale, watchErrors, type Locale } from "./helpers";

// docs/RESILIENCE.md cases 13 (huge or odd input) and 14 (the app closed mid-action), backlog
// item 27, in a real browser. Case 12 needs a signed-in shared budget, which CI has no account for:
// its page logic is tested in tests/resilience-pages.test.ts and it is on the live-site list of
// the release test (e2e/release.spec.ts).

const PROFILE_KEY = "anna_profile_v1";
const NUL = String.fromCharCode(0);
const RLO = String.fromCharCode(0x202e);
const LONG_WORD = "W".repeat(80); // one word longer than any name field keeps
const EMOJI = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u{1F600}";
const ESSAY = "A pasted essay that goes on and on. ".repeat(300);
const ODD = `${LONG_WORD}${NUL}${RLO}${EMOJI}<b>`;
const HUGE = "9".repeat(50);

/** A stored profile full of odd values, as a pasted or edited one might be. */
const ODD_PROFILE = {
  province: "QC",
  income: HUGE,
  rrsp: "1e50",
  spend: { groceries: HUGE, gas: "NaN", dining: -1 },
  budget: {
    payFrequency: "biweekly",
    bills: [{ id: "a1", name: ODD, amount: HUGE, every: "month", day: 31, month: 1 }],
    planned: [{ id: "p1", name: ESSAY, amount: 1e300, date: "2027-03-01", yearly: true, kind: "trip" }],
  },
  goals: [{ id: "g1", name: ODD, kind: "trip", target: HUGE, saved: HUGE, date: "2030-01", pace: "around" }],
  assets: [{ kind: "tfsa", name: ODD, value: HUGE, feePct: 99, accountFee: 0, interest: 0, eligDiv: 0, nonEligDiv: 0, stocksPct: 0 }],
  debts: [{ kind: "card", balance: HUGE, rate: 1e9, limit: HUGE, statementDay: 99 }],
  worthHistory: [{ month: "2026-01", net: -1e60, note: ESSAY }],
  guard: { tfsaIn: HUGE, tfsaOut: 0, rrspIn: 0, fhsaIn: 0, resp: [{ name: ODD, lifetimeIn: HUGE, yearIn: HUGE, age: 999 }] },
};

async function seed(page: Page, profile: unknown) {
  await page.goto("/faq");
  await page.evaluate(([key, value]) => window.localStorage.setItem(key, value), [PROFILE_KEY, typeof profile === "string" ? profile : JSON.stringify(profile)] as const);
}

const saved = (page: Page) => page.evaluate((key) => JSON.parse(window.localStorage.getItem(key) ?? "{}"), PROFILE_KEY);
const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test.describe("case 13: huge or odd input, on every page at 320 px", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await useLocale(context, "fr", baseURL!); // French runs longer, so it's the harder case.
  });

  for (const path of PAGES) {
    test(`a profile full of odd values: ${path}`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.setViewportSize({ width: 320, height: 800 });
      await seed(page, ODD_PROFILE);
      await page.goto(path);
      await expect(page.locator("#main h1").first()).toBeVisible();
      expect(await pageWidth(page), `${path} at 320px`).toBeLessThanOrEqual(320);
      const text = await page.locator("#main").innerText();
      expect(text.includes(NUL) || text.includes(RLO) || text.includes(LONG_WORD), "odd text shown raw").toBe(false);
      expect(text).not.toContain("Infinity");
      expect(text).not.toContain("NaN");
      expect(errors).toEqual([]);
    });
  }
});

for (const locale of ["en", "fr"] as Locale[]) {
  const t = DICT[locale];

  test.describe(locale === "en" ? "English" : "French", () => {
    test.beforeEach(async ({ context, baseURL }) => {
      await useLocale(context, locale, baseURL!);
    });

    test("case 13: a pasted essay, odd characters and 50 digits in the budget are capped, with no crash or sideways scroll", async ({ page }) => {
      const errors = watchErrors(page);
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto("/budget");
      const main = page.locator("#main");
      await main.getByRole("button", { name: t.budget.addCost }).click();
      const name = main.getByLabel(t.budget.name, { exact: true }).first();
      await name.fill(`${ESSAY}${RLO}${EMOJI}`);
      await main.getByLabel(t.budget.amount, { exact: true }).first().fill(HUGE);
      await expect.poll(async () => (await saved(page)).budget?.bills?.length).toBe(1);
      const bill = (await saved(page)).budget.bills[0];
      expect([...bill.name].length).toBeLessThanOrEqual(60);
      expect(bill.name).not.toContain(RLO);
      expect(Number.isFinite(bill.amount)).toBe(true);
      expect(bill.amount).toBeLessThanOrEqual(100_000_000);
      expect(await pageWidth(page)).toBeLessThanOrEqual(320);
      await expectNoAxeProblems(page);
      expect(errors).toEqual([]);
    });

    test("case 13: the money field holds 50 pasted digits at the largest amount and says so", async ({ page }) => {
      const errors = watchErrors(page);
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto("/start");
      const main = page.locator("#main");
      // Continue (or Skip where Continue isn't offered) until the pay question.
      for (let i = 0; i < 6 && !(await main.locator("#pay").isVisible()); i += 1) {
        await main.getByRole("button", { name: t.start.skip, exact: true }).click();
      }
      const pay = main.locator("#pay");
      await expect(pay).toBeVisible();
      await pay.fill(HUGE);
      await expect(pay).toHaveValue(locale === "fr" ? /^100\s000\s000$/ : "100,000,000");
      await expect(main.getByText(t.limits.amountCapped)).toBeVisible();
      await pay.fill("70000");
      await expect(main.getByText(t.limits.amountCapped)).toHaveCount(0);
      expect(await pageWidth(page)).toBeLessThanOrEqual(320);
      await expectNoAxeProblems(page);
      expect(errors).toEqual([]);
    });

    test("case 14: closing or reloading mid-edit keeps what was typed", async ({ page, context }) => {
      const errors = watchErrors(page);
      await page.goto("/budget");
      const main = page.locator("#main");
      await main.getByRole("button", { name: t.budget.addCost }).click();
      // Typed word by word, the way a person types, so the spaces must stay.
      const name = main.getByLabel(t.budget.name, { exact: true }).first();
      await name.fill("");
      await name.pressSequentially("Rent and hydro");
      await expect(name).toHaveValue("Rent and hydro");
      // Reload straight away, mid-edit.
      await page.reload();
      await expect(page.locator("#main").getByLabel(t.budget.name, { exact: true }).first()).toHaveValue(/^Rent and hydro\s?$/);
      // Close the tab and open the app again in a new one.
      await page.close();
      const again = await context.newPage();
      await again.goto("/budget");
      await expect(again.locator("#main").getByLabel(t.budget.name, { exact: true }).first()).toHaveValue(/^Rent and hydro\s?$/);
      expect(errors).toEqual([]);
    });
  });
}

test("the first screen of Get started carries the slogan, in English and French", async ({ page, context, baseURL }) => {
  for (const locale of ["en", "fr"] as Locale[]) {
    await useLocale(context, locale, baseURL!);
    await page.goto("/start");
    await expect(page.locator("#main").getByText(DICT[locale].brand.slogan, { exact: true })).toBeVisible();
  }
});
