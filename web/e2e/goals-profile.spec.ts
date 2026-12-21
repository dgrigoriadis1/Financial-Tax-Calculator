import { expect, test, type Page } from "@playwright/test";
import { goalPlan } from "../lib/goals/engine";
import type { Goal, GoalPace } from "../lib/goals/schema";
import { formatMoney, formatMonth } from "../lib/ui/money";
import { DICT, expectNoAxeProblems, plain, useLocale, watchErrors, type Locale } from "./helpers";

// Tester pass, Dec 21, 2026: click through the first run (/start), the goals card on /budget,
// and the five tools whose figures moved into the shared profile (PR 170, docs/PROFILE-MAP.md),
// in a real browser, as a person would. Expected figures come from the same engines the app uses.

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** A dictionary line as a pattern: the given {names} filled in, any others matching anything. */
const lineRe = (template: string, vars: Record<string, string>) =>
  new RegExp(
    plain(template)
      .split(/(\{[a-z]+\})/i)
      .map((part) => {
        const m = part.match(/^\{([a-z]+)\}$/i);
        if (!m) return esc(part).replace(/\s+/g, "\\s+");
        return m[1] in vars ? esc(vars[m[1]]).replace(/\s+/g, "\\s+") : ".+?";
      })
      .join(""),
  );
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const goal = (target: number, saved: number, date: string, pace: GoalPace): Goal => ({ id: "x", name: "x", kind: "other", target, saved, date, pace });

/** Nothing in the page sticks out past the screen's right edge, even where the page clips it. */
async function expectFitsWidth(page: Page, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const out = await page.evaluate(() => {
    const edge = document.documentElement.clientWidth + 0.5;
    return [...document.querySelectorAll("main *")]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 1 && r.height > 0 && r.right > edge;
      })
      .map((el) => `${el.tagName.toLowerCase()}.${el.className} (${Math.round(el.getBoundingClientRect().right)}px)`);
  });
  expect(out).toEqual([]);
}

for (const locale of ["en", "fr"] as Locale[]) {
  const t = DICT[locale];
  const s = t.start;
  const g = t.goals;
  const money = (n: number) => formatMoney(n, locale);

  test.describe(`${locale === "en" ? "English" : "French"}`, () => {
    test.beforeEach(async ({ context, baseURL }) => {
      await useLocale(context, locale, baseURL!);
    });

    test("first run: help, a goal with an amount, a date and a pace, the plan, a first look, then keep going to the budget", async ({ page }) => {
      const errors = watchErrors(page);
      const year = new Date().getFullYear() + 2;
      const date = `${year}-06`;
      const push = goalPlan(goal(6000, 0, date, "aggressive"), today());
      const close = goalPlan(goal(6000, 0, date, "around"), today());

      await page.goto("/start");
      await expect(page.getByRole("heading", { name: s.helpHeading })).toBeVisible();
      await page.getByLabel(s.help.save).check();
      await page.getByLabel(s.help.budget).check();
      await expectNoAxeProblems(page);
      await page.getByRole("button", { name: s.next, exact: true }).click();

      await expect(page.getByRole("heading", { name: s.goalsHeading })).toBeFocused();
      await page.getByRole("button", { name: g.add }).click();
      await page.getByLabel(g.kind).selectOption("trip");
      await page.getByLabel(g.target).fill("6000");
      await page.getByLabel(`${g.date}: ${g.dateMonth}`).selectOption("6");
      await page.getByLabel(g.dateYear).selectOption(String(year));
      // A new goal lands close to its date until the pace is chosen.
      await expect(page.getByText(lineRe(g.lineAround, { monthly: money(close.monthly), date: formatMonth(date, locale), late: formatMonth(close.lands, locale) }))).toBeVisible();
      await expectNoAxeProblems(page);
      await page.getByRole("button", { name: s.next, exact: true }).click();

      await expect(page.getByRole("heading", { name: s.paceHeading })).toBeVisible();
      const hard = page.getByRole("radio", { name: lineRe(s.paceAggressive, { amount: money(push.monthly) }) });
      await expect(page.getByRole("radio", { name: lineRe(s.paceAround, { amount: money(close.monthly) }) })).toBeVisible();
      await hard.check();
      await expect(hard).toBeChecked();
      await expectNoAxeProblems(page);
      await page.getByRole("button", { name: s.next, exact: true }).click();

      await expect(page.getByRole("heading", { name: s.planHeading })).toBeVisible();
      await expect(page.getByText(lineRe(s.planGoalLine, { name: g.kinds.trip, target: money(6000), date: formatMonth(date, locale), monthly: money(push.monthly) }))).toBeVisible();
      await expect(page.getByText(lineRe(s.planTotal, { amount: money(push.monthly) }))).toBeVisible();
      await expectNoAxeProblems(page);
      await page.getByRole("button", { name: s.next, exact: true }).click();

      await expect(page.getByRole("heading", { name: s.tasteHeading })).toBeVisible();
      await page.getByLabel(t.budget.salary).fill("70000");
      await expect(page.getByText(lineRe(s.tastePay, {}))).toBeVisible();
      await expect(page.getByText(lineRe(s.tasteLeft, {}))).toBeVisible();
      await expectNoAxeProblems(page);
      await page.getByRole("button", { name: s.next, exact: true }).click();

      await expect(page.getByRole("heading", { name: s.saveHeading })).toBeVisible();
      await expectNoAxeProblems(page);
      await page.getByRole("link", { name: s.saveSkip }).click();

      await expect(page).toHaveURL(/\/budget$/);
      await expect(page.getByRole("heading", { name: g.heading, exact: true })).toBeVisible();
      await expect(page.getByLabel(g.target)).toHaveValue("6000");
      await expect(page.getByLabel(new RegExp(`^${esc(g.pace)}`))).toHaveValue("aggressive");
      // The goal's set-aside: its line, and the Goals column of this month in the 12-month table.
      await expect(page.getByText(lineRe(g.lineAggressive, { monthly: money(push.monthly), date: formatMonth(date, locale) }))).toBeVisible();
      await expect(page.getByRole("columnheader", { name: t.budget.colGoals, exact: true })).toBeVisible();
      const firstMonth = page.locator("table.months").first().locator("tbody tr").first();
      await expect(firstMonth.locator("td").nth(4)).toHaveText(money(push.monthly));
      // The goal-vs-spending headline.
      await expect(page.getByRole("heading", { name: g.checkHeading, exact: true })).toBeVisible();
      await expect(page.getByText(new RegExp(`${lineRe(g.checkUnder, {}).source}|${lineRe(g.checkOver, {}).source}`))).toBeVisible();
      await expectNoAxeProblems(page);
      expect(errors).toEqual([]);
    });

    test("first run fits a 320 px phone at every step, with no sideways scroll", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto("/start");
      await expectFitsWidth(page, 320);
      await page.getByLabel(s.help.save).check();
      await page.getByRole("button", { name: s.next, exact: true }).click();
      await page.getByRole("button", { name: g.add }).click();
      await page.getByLabel(g.target).fill("123456");
      await page.getByLabel(g.saved).fill("1000");
      await expectFitsWidth(page, 320);
      for (const heading of [s.paceHeading, s.planHeading, s.tasteHeading, s.saveHeading]) {
        await page.getByRole("button", { name: s.next, exact: true }).click();
        await expect(page.getByRole("heading", { name: heading })).toBeVisible();
        if (heading === s.tasteHeading) await page.getByLabel(t.budget.salary).fill("85000");
        await expectFitsWidth(page, 320);
      }
      await expectNoAxeProblems(page);
    });

    test("tax calculator: slip and deduction figures stay after a reload, with the same result", async ({ page }) => {
      const f = t.fields;
      const box = (name: string) => page.getByRole("spinbutton", { name, exact: true });
      await page.goto("/tools/tax-calculator");
      await box(f.employment).fill("80000");
      await box(f.federalWithheld).fill("11000");
      await box(f.provincialWithheld).fill("4500");
      await box(f.donations).fill("750");
      await box(f.medical).fill("3200");
      const results = page.locator(".results").first();
      await expect(results).toContainText(new RegExp(`${esc(t.tax.refund)}|${esc(t.tax.youOwe)}`));
      const before = await results.innerText();
      await page.reload();
      await expect(box(f.employment)).toHaveValue("80000");
      await expect(box(f.federalWithheld)).toHaveValue("11000");
      await expect(box(f.provincialWithheld)).toHaveValue("4500");
      await expect(box(f.donations)).toHaveValue("750");
      await expect(box(f.medical)).toHaveValue("3200");
      await expect(results).toHaveText(before, { useInnerText: true });
      await expectNoAxeProblems(page);
    });

    test("pension timing: the figures stay after a reload, with the same best start age and table", async ({ page }) => {
      const p = t.pensions;
      const box = (name: string) => page.getByRole("spinbutton", { name });
      await page.goto("/tools/pension-timing");
      await box(p.cppAt65).fill("900");
      await box(p.years).fill("35");
      await box(p.other).fill("25000");
      await box(p.until).fill("92");
      const best = page.getByRole("heading", { level: 2 }).filter({ hasText: lineRe(p.bestHeading, { until: "92" }) });
      await expect(best).toBeVisible();
      const heading = await best.innerText();
      const table = await page.locator("table").first().innerText();
      await page.reload();
      await expect(box(p.cppAt65)).toHaveValue("900");
      await expect(box(p.years)).toHaveValue("35");
      await expect(box(p.other)).toHaveValue("25000");
      await expect(box(p.until)).toHaveValue("92");
      await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
      await expect(page.locator("table").first()).toHaveText(table, { useInnerText: true });
      // Figures in a table sit right-aligned in the number font (tester pass, Dec 21).
      const cell = page.locator("table").first().locator("tbody td").first();
      expect(await cell.evaluate((el) => getComputedStyle(el).textAlign)).toBe("right");
      expect(await cell.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/JetBrains/i);
      await expectNoAxeProblems(page);
    });

    test("savings room: the year you turned 18 stays after a reload, with the same room it works out", async ({ page }) => {
      const r = t.room;
      await page.goto("/tools/savings-room");
      await page.locator("summary", { hasText: r.neverTfsa }).click();
      await page.getByRole("spinbutton", { name: r.turned18 }).fill("2012");
      const use = page.getByRole("button", { name: lineRe(r.useThis, {}) });
      await expect(use).toBeVisible();
      const label = await use.innerText();
      await page.reload();
      await page.locator("summary", { hasText: r.neverTfsa }).click();
      await expect(page.getByRole("spinbutton", { name: r.turned18 })).toHaveValue("2012");
      await expect(page.getByRole("button", { name: label })).toBeVisible();
      await expectNoAxeProblems(page);
    });

    test("currency cost: the figures stay after a reload on /net-worth, with the same table", async ({ page }) => {
      const f = t.fx;
      await page.goto("/net-worth");
      await page.getByRole("spinbutton", { name: f.yearly }).fill("12000");
      await page.getByRole("spinbutton", { name: f.size }).fill("2000");
      await page.getByRole("spinbutton", { name: f.own }).fill("0.2");
      const table = page.locator("table").filter({ hasText: f.colWhere });
      await expect(table).toContainText(f.yourRate);
      const rows = await table.locator("tbody").innerText();
      await page.reload();
      await expect(page.getByRole("spinbutton", { name: f.yearly })).toHaveValue("12000");
      await expect(page.getByRole("spinbutton", { name: f.size })).toHaveValue("2000");
      await expect(page.getByRole("spinbutton", { name: f.own })).toHaveValue("0.2");
      await expect(table.locator("tbody")).toHaveText(rows, { useInnerText: true });
      await expectNoAxeProblems(page);
    });

    test("parental leave: the plan stays after a reload on /family/leave, with the same estimate", async ({ page }) => {
      const l = t.leave;
      await page.goto("/check");
      await page.locator("#main").getByLabel(t.check.province).selectOption("ON");
      await page.getByLabel(t.check.income).fill("72000");
      await page.goto("/family/leave");
      const start = `${new Date().getFullYear() + 1}-05-03`;
      const plan = page.getByRole("combobox", { name: new RegExp(`^${esc(l.plan)}`) });
      await page.getByLabel(l.start, { exact: true }).fill(start);
      await plan.selectOption("eiExtended");
      await page.getByRole("spinbutton", { name: l.parentalWeeks }).fill("50");
      await page.locator("summary", { hasText: l.topUpHeading }).click();
      await page.getByRole("spinbutton", { name: l.topUpPct }).fill("80");
      await page.getByRole("spinbutton", { name: l.topUpWeeks }).fill("12");
      const summary = page.locator("p.stat-value").first();
      await expect(summary).toContainText(lineRe(l.summary, {}));
      const before = await summary.innerText();
      await page.reload();
      await expect(page.getByLabel(l.start, { exact: true })).toHaveValue(start);
      await expect(plan).toHaveValue("eiExtended");
      await expect(page.getByRole("spinbutton", { name: l.parentalWeeks })).toHaveValue("50");
      await page.locator("summary", { hasText: l.topUpHeading }).click();
      await expect(page.getByRole("spinbutton", { name: l.topUpPct })).toHaveValue("80");
      await expect(page.getByRole("spinbutton", { name: l.topUpWeeks })).toHaveValue("12");
      await expect(summary).toHaveText(before, { useInnerText: true });
      await expectNoAxeProblems(page);
    });
  });
}

test("budget goals: a new pace changes the monthly amount and the landing month; a removed goal comes back with Undo", async ({ page, context, baseURL }) => {
  await useLocale(context, "en", baseURL!);
  const t = DICT.en;
  const g = t.goals;
  const money = (n: number) => formatMoney(n, "en");
  const year = new Date().getFullYear() + 3;
  const date = `${year}-03`;
  const close = goalPlan(goal(12000, 2000, date, "around"), today());
  const push = goalPlan(goal(12000, 2000, date, "aggressive"), today());
  expect(push.monthly).toBeGreaterThan(close.monthly);

  await page.goto("/budget");
  await page.getByRole("button", { name: g.add }).click();
  await page.getByLabel(g.kind).selectOption("car");
  await page.getByLabel(g.target).fill("12000");
  await page.getByLabel(g.saved).fill("2000");
  await page.getByLabel(`${g.date}: ${g.dateMonth}`).selectOption("3");
  // The budget page also has "Yearly salary", so the year picker is found as a picker whose name starts with "Year".
  await page.getByRole("combobox", { name: new RegExp(`^${esc(g.dateYear)}`) }).selectOption(String(year));
  const around = lineRe(g.lineAround, { monthly: money(close.monthly), date: formatMonth(date, "en"), late: formatMonth(close.lands, "en") });
  await expect(page.getByText(around)).toBeVisible();

  await page.getByLabel(/^Pace/).selectOption("aggressive");
  await expect(page.getByText(around)).toHaveCount(0);
  await expect(page.getByText(lineRe(g.lineAggressive, { monthly: money(push.monthly), date: formatMonth(date, "en") }))).toBeVisible();
  await expectNoAxeProblems(page);

  await page.getByRole("button", { name: `${g.remove}: ${g.kinds.car}` }).click();
  await expect(page.getByLabel(g.target)).toHaveCount(0);
  await page.locator(".toast").getByRole("button", { name: t.budget.undo }).click();
  await expect(page.getByLabel(g.target)).toHaveValue("12000");
  await expect(page.getByLabel(/^Pace/)).toHaveValue("aggressive");
});
