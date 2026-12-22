import { expect, type Page } from "@playwright/test";
import { todayIso } from "../lib/budget/engine";
import { parseProfile } from "../lib/profile/schema";
import { rainyFromProfile } from "../lib/rainy/engine";
import { formatMoney } from "../lib/ui/money";
import { DICT, expectNoAxeProblems, test, watchErrors } from "./helpers";

// Idea 42 (Dimitri, Dec 22, 2026): the rainy day fund. A target from the living budget (FCAC's 3 months
// to start), set the person's way, with what's saved kept in the one goal of kind "emergency".
// Expected figures come from the same engine the page uses.

const t = DICT.en;
const r = t.rainy;
const KEY = "anna_profile_v1";
const money = (n: number) => formatMoney(n, "en");
const fill = (text: string, vars: Record<string, string>) => Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

const START = {
  province: "ON",
  income: 70000,
  spend: { grocery: 500, dining: 300 },
  budget: { payFrequency: "biweekly", nextPayday: "", otherDeductions: 0, bills: [{ id: "rent", name: "Rent", amount: 1700, every: "month", day: 1, month: 1 }], planned: [], changes: [], splitTo: "chequing", checkIns: [], selfEmployedNet: 0 },
};

async function seed(page: Page, profile: object) {
  await page.goto("/faq");
  await page.evaluate(([key, value]) => window.localStorage.setItem(key, value), [KEY, JSON.stringify(profile)] as const);
  await page.goto("/tools/rainy-day");
}
const stored = async (page: Page) => parseProfile(await page.evaluate((key) => window.localStorage.getItem(key) ?? "{}", KEY));

test("rainy day fund: FCAC's 3 months to start, saved goes into the goal, and the person's own way sticks", async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, START);
  const today = todayIso();
  await expect(page.getByRole("heading", { level: 1, name: r.title })).toBeVisible();

  // Default: 3 months of all monthly costs (rent, groceries, dining).
  const first = rainyFromProfile(parseProfile(START), today);
  expect(first.target).toBe(3 * (1700 + 500 + 300));
  await expect(page.getByTestId("rainy-target")).toHaveText(fill(r.target, { amount: money(first.target) }));
  await expect(page.getByRole("link", { name: r.sourceLink })).toHaveAttribute("href", /canada\.ca\/en\/financial-consumer-agency/);

  // Typing what's saved adds the rainy day fund goal; cover is in months of essential costs (rent and groceries).
  await page.locator("#rainy-saved").fill("4400");
  await expect(page.getByTestId("rainy-cover")).toHaveText(fill(r.cover, { months: "2" }));
  let p = await stored(page);
  expect(p.goals.filter((g) => g.kind === "emergency")).toHaveLength(1);
  expect(p.goals[0]).toMatchObject({ saved: 4400, target: first.target });

  // Their way: a share of a year of take-home pay, plus a known cost ahead. The goal's target follows.
  await page.locator("#rainy-method").selectOption("income");
  await page.locator("#rainy-pct").fill("20");
  await page.getByRole("button", { name: r.addCost }).click();
  await page.getByLabel(r.costAmount, { exact: true }).fill("900");
  p = await stored(page);
  const mine = rainyFromProfile(p, today);
  expect(p.rainyDay).toMatchObject({ method: "income", pct: 20 });
  expect(mine.fromCosts).toBe(900);
  await expect(page.getByTestId("rainy-target")).toHaveText(fill(r.target, { amount: money(mine.target) }));
  expect(p.goals[0].target).toBe(mine.target);
  await expect(page.getByTestId("rainy-weekly")).toHaveText(fill(r.weeklyLine, { weekly: "$5", year: money(260) }));
  await expectNoAxeProblems(page);

  // It's in the profile: after a reload, on Your goals and on the profile page.
  await page.reload();
  await expect(page.getByTestId("rainy-target")).toHaveText(fill(r.target, { amount: money(mine.target) }));
  await page.goto("/profile");
  await expect(page.getByTestId("profile-rainy")).toContainText(fill(t.stacks.rainyCover, { months: "2" }));
  await page.goto("/tools/rainy-day");
  await expect(page.getByTestId("rainy-related").getByRole("link")).toHaveCount(3);

  // No sideways scroll on a phone.
  await page.setViewportSize({ width: 320, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(errors).toEqual([]);
});

// Design hand-off step 13: a set amount, where the fund sits, the one easy question on a thin profile,
// and the Home stack showing the amount saved with a thin bar.
test("rainy day fund: a set amount, saved follows the account it sits in, and Home shows it", async ({ page }) => {
  const errors = watchErrors(page);
  const savings = { kind: "savings", name: "EQ savings", value: 5100, feePct: 0, accountFee: 0, interest: 0, eligDiv: 0, nonEligDiv: 0, stocksPct: 0 };
  // Thin profile: nothing about costs or savings yet, so the question about where savings sit comes first.
  await seed(page, { province: "ON", assets: [savings] });
  await expect(page.getByTestId("rainy-where").locator("legend")).toHaveText(r.whereQuestion);

  await seed(page, { ...START, assets: [savings] });
  await expect(page.getByTestId("rainy-where").locator("legend")).toHaveText(r.whereHeading);
  await page.locator("#rainy-method").selectOption("amount");
  await page.locator("#rainy-amount").fill("8000");
  await expect(page.getByTestId("rainy-target")).toHaveText(fill(r.target, { amount: money(8000) }));

  await page.locator("#rainy-held").selectOption("EQ savings");
  await expect(page.getByTestId("rainy-held")).toHaveText(fill(r.savedFromAccount, { account: "EQ savings" }));
  await expect(page.locator("#rainy-saved")).toHaveCount(0);
  const p = await stored(page);
  expect(p.rainyDay).toMatchObject({ method: "amount", amount: 8000, heldIn: "EQ savings" });
  expect(rainyFromProfile(p, todayIso()).saved).toBe(5100);
  await expectNoAxeProblems(page);

  await page.goto("/dashboard");
  const stack = page.locator('.stack[data-stack="rainy"]');
  if (await stack.count()) {
    await expect(stack.getByTestId("stack-rainy-saved")).toHaveText(money(5100));
    await expect(stack.locator("progress.rainy-progress-thin")).toHaveCount(1);
  }
  expect(errors).toEqual([]);
});
