import { expect, type Page } from "@playwright/test";
import { test } from "./helpers";
import { goalPlan } from "../lib/goals/engine";
import type { Goal, GoalPace } from "../lib/goals/schema";
import { takeHome } from "../lib/budget/takehome";
import { rrspPart } from "../lib/check/engine";
import { PROVINCES } from "../lib/tax/provinces";
import { CURRENT_TAX_YEAR } from "../lib/tax/years";
import { formatMoney, formatMonth, moneyText } from "../lib/ui/money";
import { DICT, expectNoAxeProblems, plain, useLocale, watchErrors, type Locale } from "./helpers";

// Tester pass, Dec 21, 2026: click through the first run (/start), the goals card on /budget,
// (the first run rebuilt for the five onboarding rules and the design team's setup decisions, backlog item 31)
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

    test("first run: one question a screen, a goal one detail at a time, the plan, then the money check first and take-home second", async ({ page }) => {
      const errors = watchErrors(page);
      const year = new Date().getFullYear() + 2;
      const date = `${year}-06`;
      const push = goalPlan(goal(6000, 500, date, "aggressive"), today());
      const close = goalPlan(goal(6000, 500, date, "around"), today());
      const rrsp = rrspPart({ province: "ON", income: 70000, rrsp: 5000, spend: {}, currentCard: "none" });
      const payday = takeHome("ON", 70000).net / 26;
      const next = () => page.getByRole("button", { name: s.next, exact: true }).click();
      const stepIs = (n: number, total: number) => expect(page.locator("section[aria-labelledby='first-run-step'] > .eyebrow")).toHaveText(s.step.replace("{n}", String(n)).replace("{total}", String(total)));
      const field = (name: string) => page.getByRole("textbox", { name, exact: true });

      await page.goto("/start");
      await expect(page.getByRole("heading", { name: s.helpHeading })).toBeVisible();
      await expect(page.getByRole("button", { name: s.back, exact: true })).toHaveCount(0);
      await page.getByLabel(s.help.save).check();
      await page.getByLabel(s.help.tax).check();
      await expectNoAxeProblems(page);
      await next();

      // One goal, one detail a screen. The count grows once a goal is started.
      await expect(page.getByRole("heading", { name: s.goalKindHeading })).toBeFocused();
      await stepIs(2, 12);
      await expect(page.locator("main").getByRole("combobox")).toHaveCount(0);
      await page.getByRole("radio", { name: g.kinds.trip, exact: true }).check();
      await stepIs(2, 17);
      await expectNoAxeProblems(page);
      await next();

      await expect(page.getByRole("heading", { name: s.goalCostHeading })).toBeFocused();
      const cost = field(`${g.target}: ${g.kinds.trip}`);
      await expect(cost).toHaveAttribute("inputmode", "decimal");
      await cost.fill("6000");
      await expect(cost).toHaveValue(moneyText(6000, locale));
      await expectNoAxeProblems(page);
      await next();

      await expect(page.getByRole("heading", { name: s.goalSavedHeading })).toBeFocused();
      await field(`${g.saved}: ${g.kinds.trip}`).fill("500");
      await next();

      await expect(page.getByRole("heading", { name: s.goalDateHeading })).toBeFocused();
      await page.getByLabel(g.dateMonth).selectOption("6");
      await page.getByLabel(g.dateYear).selectOption(String(year));
      await expectNoAxeProblems(page);
      await next();

      await expect(page.getByRole("heading", { name: s.paceHeading })).toBeFocused();
      const hard = page.getByRole("radio", { name: lineRe(s.paceAggressive, { amount: money(push.monthly) }) });
      const around = page.getByRole("radio", { name: lineRe(s.paceAround, { amount: money(close.monthly) }) });
      // Nothing picked for the person.
      await expect(hard).not.toBeChecked();
      await expect(around).not.toBeChecked();
      await hard.check();
      await expectNoAxeProblems(page);
      await next();

      await expect(page.getByRole("heading", { name: s.goalsHeading })).toBeFocused();
      await expect(page.getByText(lineRe(s.planGoalLine, { name: g.kinds.trip, target: money(6000), date: formatMonth(date, locale), monthly: money(push.monthly) }))).toBeVisible();
      // Back keeps every answer.
      await page.getByRole("button", { name: s.back, exact: true }).click();
      await expect(hard).toBeChecked();
      await page.getByRole("button", { name: s.back, exact: true }).click();
      await page.getByRole("button", { name: s.back, exact: true }).click();
      await expect(field(`${g.saved}: ${g.kinds.trip}`)).toHaveValue(moneyText(500, locale));
      for (let i = 0; i < 3; i++) await next();
      await expectNoAxeProblems(page);
      await next();

      // Province as rows to tap, then pay on its own screen.
      await expect(page.getByRole("heading", { name: s.provinceHeading })).toBeFocused();
      await stepIs(8, 17);
      await expect(page.locator("main").getByRole("combobox")).toHaveCount(0);
      await page.getByRole("radio", { name: PROVINCES.ON.name, exact: true }).check();
      await expectNoAxeProblems(page);
      await next();

      await expect(page.getByRole("heading", { name: s.payHeading })).toBeFocused();
      const pay = field(s.payLabel);
      await expect(pay).toHaveAttribute("inputmode", "decimal");
      await expect(page.locator("main").getByRole("spinbutton")).toHaveCount(0);
      await pay.fill("70000");
      await expect(pay).toHaveValue(moneyText(70000, locale));
      await expectNoAxeProblems(page);
      await next();

      await expect(page.getByRole("heading", { name: s.freqHeading })).toBeFocused();
      await page.getByRole("radio", { name: t.budget.freqBiweekly, exact: true }).check();
      await page.getByRole("button", { name: s.back, exact: true }).click();
      await expect(pay).toHaveValue(moneyText(70000, locale));
      await next();
      await expect(page.getByRole("radio", { name: t.budget.freqBiweekly, exact: true })).toBeChecked();
      await next();

      // Asked only because "Pay less tax" was picked.
      await expect(page.getByRole("heading", { name: s.rrspHeading })).toBeFocused();
      await field(s.rrspLabel).fill("5000");
      await expectNoAxeProblems(page);
      await next();

      // The setup questions (design, Dec 21, step3-setup.md section 2): one each, rows to tap, nothing picked.
      await expect(page.getByRole("heading", { name: s.cardsHeading })).toBeFocused();
      await stepIs(12, 17);
      await expect(page.getByRole("radio", { name: s.yes, exact: true })).not.toBeChecked();
      await page.getByRole("radio", { name: s.yes, exact: true }).check();
      await expectNoAxeProblems(page);
      await next();

      // Where you live took the household question's place (Dimitri, Dec 21, 2026): who lives with you comes later.
      await expect(page.getByRole("heading", { name: s.housingHeading })).toBeFocused();
      const main = page.locator("#main");
      for (const v of ["rent", "mortgage", "owned", "family"] as const) {
        const option = main.getByRole("radio", { name: s.housing[v], exact: true });
        await expect(option).not.toBeChecked();
        // Each answer has its small hint under it, read out with the answer.
        await expect(option).toHaveAccessibleDescription(plain(s.housingHelp[v]));
        await expect(main.getByText(plain(s.housingHelp[v]), { exact: true })).toBeVisible();
      }
      await main.getByRole("radio", { name: s.housing.mortgage, exact: true }).check();
      await expectNoAxeProblems(page);
      await next();

      await expect(page.getByRole("heading", { name: s.investHeading })).toBeFocused();
      await expect(main.getByRole("radio", { name: s.invest.pension, exact: true })).toHaveAccessibleDescription(plain(s.investHelp.pension));
      await page.getByRole("radio", { name: s.invest.pension, exact: true }).check();
      // Back keeps the answer, and the home question is still there to change.
      await page.getByRole("button", { name: s.back, exact: true }).click();
      await expect(page.getByRole("heading", { name: s.housingHeading })).toBeFocused();
      await expect(main.getByRole("radio", { name: s.housing.mortgage, exact: true })).toBeChecked();
      await next();
      await expect(page.getByRole("radio", { name: s.invest.pension, exact: true })).toBeChecked();
      await expectNoAxeProblems(page);
      await next();

      await expect(page.getByRole("heading", { name: s.sharesHeading })).toBeFocused();
      await page.getByRole("radio", { name: s.yes, exact: true }).check();
      await expectNoAxeProblems(page);
      await next();

      await expect(page.getByRole("heading", { name: s.planHeading })).toBeFocused();
      // A mortgage turns on the rate change tool and Net worth (design hand-off step 5, Dec 22, 2026).
      for (const id of ["found", "pay", "budget", "profile", "room", "cards", "rate", "worth", "pension", "shared", "goals"] as const) {
        await expect(page.getByRole("checkbox", { name: plain(t.stacks.names[id]) })).toBeChecked();
      }
      // Nothing was asked about the household, so Family and Benefits aren't started here.
      await expect(page.getByRole("checkbox", { name: plain(t.stacks.names.family) })).toHaveCount(0);
      // A work pension turns on Pension, not capital gains.
      await expect(page.getByRole("checkbox", { name: plain(t.stacks.names.gains) })).toHaveCount(0);
      // Switched off here, Shared costs stays a suggestion on Home.
      await page.getByRole("checkbox", { name: plain(t.stacks.names.shared) }).uncheck();
      await expect(page.getByText(lineRe(s.planTotal, { amount: money(push.monthly) }))).toBeVisible();
      await expectNoAxeProblems(page);
      await next();

      // The last look: the money check's result first, with its source and date, take-home second.
      await expect(page.getByRole("heading", { name: s.resultHeading })).toBeFocused();
      await stepIs(17, 17);
      const found = page.getByText(lineRe(t.check.found, { amount: money(rrsp.amount) }));
      await expect(found).toBeVisible();
      await expect(page.getByText(t.figure.derived).first()).toBeVisible();
      const finds = page.getByRole("list", { name: plain(s.resultFindsLabel) });
      await expect(finds.getByText(lineRe(t.check.rrspLine, { contribution: money(5000), amount: money(rrsp.amount) }))).toBeVisible();
      await expect(finds.getByText(lineRe(s.resultRrspSource, { year: String(CURRENT_TAX_YEAR) }))).toBeVisible();
      const paydayLine = page.getByText(lineRe(s.resultPay, { amount: money(payday) }));
      await expect(paydayLine).toBeVisible();
      const [foundY, payY] = await Promise.all([found.boundingBox(), paydayLine.boundingBox()]);
      expect(foundY!.y).toBeLessThan(payY!.y);
      await expect(page.getByRole("link", { name: s.resultOpen })).toHaveAttribute("href", "/check");
      await expect(page.getByRole("link", { name: s.resultHome })).toHaveAttribute("href", "/");
      await expectNoAxeProblems(page);

      // Everything went into the one profile: the budget and the dashboard read it.
      await page.goto("/budget");
      await expect(page.getByRole("heading", { name: g.heading, exact: true })).toBeVisible();
      await expect(page.getByLabel(g.target)).toHaveValue("6000");
      await expect(page.getByLabel(new RegExp(`^${esc(g.pace)}`))).toHaveValue("aggressive");
      await expect(page.getByText(lineRe(g.lineAggressive, { monthly: money(push.monthly), date: formatMonth(date, locale) }))).toBeVisible();
      await expect(page.getByRole("columnheader", { name: t.budget.colGoals, exact: true })).toBeVisible();
      const firstMonth = page.locator("table.months").first().locator("tbody tr").first();
      await expect(firstMonth.locator("td").nth(4)).toHaveText(money(push.monthly));
      await expect(page.getByRole("heading", { name: g.checkHeading, exact: true })).toBeVisible();
      await expectNoAxeProblems(page);
      await page.goto("/dashboard");
      const stacks = page.getByRole("region", { name: t.stacks.label });
      for (const name of [plain(t.dash.foundTitle), t.dash.payTitle, t.dash.monthTitle, t.dash.profileTitle, t.dash.goalsTitle, t.dash.roomTitle, t.stacks.names.cards, t.worth.dashTitle, t.stacks.names.pension]) {
        await expect(stacks.getByRole("heading", { name, exact: true })).toBeVisible();
      }
      await expect(stacks.getByRole("heading", { name: t.stacks.names.shared, exact: true })).toHaveCount(0);
      await expect(page.getByRole("button", { name: t.stacks.add.replace("{name}", t.stacks.names.shared) })).toBeVisible();
      // No card spending yet: Cards says what to add.
      await expect(stacks.getByText(t.stacks.cardsNone)).toBeVisible();
      // The profile and the setup answers in it: the mortgage answer is kept, and the household is left to later.
      const kept = await page.evaluate(() => JSON.parse(window.localStorage.getItem("anna_profile_v1") ?? "{}"));
      expect(kept.setup).toMatchObject({ cards: "yes", housing: "mortgage", invest: "pension", shares: "yes", family: "" });
      await expect(stacks.getByText(lineRe(t.stacks.pensionSource, {}))).toBeVisible();
      await expectNoAxeProblems(page);
      expect(errors).toEqual([]);
    });

    test("first run fits a 320 px phone at every step, with no sideways scroll", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto("/start");
      await expectFitsWidth(page, 320);
      await page.getByLabel(s.help.save).check();
      await page.getByRole("button", { name: s.next, exact: true }).click();
      await expectFitsWidth(page, 320);
      await page.getByRole("radio", { name: g.kinds.home, exact: true }).check();
      const screens = [s.goalCostHeading, s.goalSavedHeading, s.goalDateHeading, s.paceHeading, s.goalsHeading, s.provinceHeading, s.payHeading, s.freqHeading, s.cardsHeading, s.housingHeading, s.investHeading, s.sharesHeading, s.planHeading, s.resultHeading];
      for (const heading of screens) {
        await page.getByRole("button", { name: s.next, exact: true }).click();
        await expect(page.getByRole("heading", { name: heading })).toBeFocused();
        if (heading === s.goalCostHeading) await page.getByRole("textbox", { name: `${g.target}: ${g.kinds.home}`, exact: true }).fill("123456789");
        if (heading === s.payHeading) await page.getByRole("textbox", { name: s.payLabel, exact: true }).fill("85000");
        if (heading === s.housingHeading) await page.locator("#main").getByRole("radio", { name: s.housing.family, exact: true }).check();
        if (heading === s.investHeading) await page.getByRole("radio", { name: s.invest.both, exact: true }).check();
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
      // Figures in a table sit right-aligned, in the same font as the words, digits lined up (tester pass, Dec 21; one font, Dec 22).
      const cell = page.locator("table").first().locator("tbody td").first();
      expect(await cell.evaluate((el) => getComputedStyle(el).textAlign)).toBe("right");
      expect(await cell.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/Manrope/i);
      expect(await cell.evaluate((el) => getComputedStyle(el).fontVariantNumeric)).toContain("tabular-nums");
      await expectNoAxeProblems(page);
    });

    test("savings room: the year you turned 18 stays after a reload, with the same room it works out", async ({ page }) => {
      const r = t.room;
      await page.goto("/tools/savings-room");
      await page.locator("#main summary", { hasText: r.neverTfsa }).click();
      await page.getByRole("spinbutton", { name: r.turned18 }).fill("2012");
      const use = page.getByRole("button", { name: lineRe(r.useThis, {}) });
      await expect(use).toBeVisible();
      const label = await use.innerText();
      await page.reload();
      await page.locator("#main summary", { hasText: r.neverTfsa }).click();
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
      await page.locator("#main").getByLabel(t.check.income).fill("72000");
      await page.goto("/family/leave");
      const start = `${new Date().getFullYear() + 1}-05-03`;
      const plan = page.getByRole("combobox", { name: new RegExp(`^${esc(l.plan)}`) });
      await page.getByLabel(l.start, { exact: true }).fill(start);
      await plan.selectOption("eiExtended");
      await page.getByRole("spinbutton", { name: l.parentalWeeks }).fill("50");
      await page.locator("#main summary", { hasText: l.topUpHeading }).click();
      await page.getByRole("spinbutton", { name: l.topUpPct }).fill("80");
      await page.getByRole("spinbutton", { name: l.topUpWeeks }).fill("12");
      const summary = page.locator("p.stat-value").first();
      await expect(summary).toContainText(lineRe(l.summary, {}));
      const before = await summary.innerText();
      await page.reload();
      await expect(page.getByLabel(l.start, { exact: true })).toHaveValue(start);
      await expect(plan).toHaveValue("eiExtended");
      await expect(page.getByRole("spinbutton", { name: l.parentalWeeks })).toHaveValue("50");
      await page.locator("#main summary", { hasText: l.topUpHeading }).click();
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

// Idea 29 (Dimitri, Dec 21, 2026): "Explain your goal in a few words", in setup and later in Your goals.
test("goal write-in: a few words in setup, edited later in Your goals, kept in the profile after a reload", async ({ page, context, baseURL }) => {
  await useLocale(context, "en", baseURL!);
  const t = DICT.en;
  const s = t.start;
  const g = t.goals;
  const count = (n: number) => g.noteCount.replace("{n}", String(n)).replace("{max}", "80");
  const stored = () => page.evaluate(() => JSON.parse(window.localStorage.getItem("anna_profile_v1") ?? "{}").goals ?? []);

  // Setup: typing the write-in first starts a goal, the kind picked after keeps it.
  await page.goto("/start");
  await page.getByLabel(s.help.save).check();
  await page.getByRole("button", { name: s.next, exact: true }).click();
  await expect(page.getByRole("heading", { name: s.goalKindHeading })).toBeFocused();
  const note = page.getByRole("textbox", { name: g.note, exact: true });
  await expect(note).toHaveAttribute("maxlength", "80");
  await note.fill("Two weeks in Japan next spring");
  await expect(page.getByText(count(30), { exact: true })).toBeVisible();
  await page.getByRole("radio", { name: g.kinds.trip, exact: true }).check();
  await expect(note).toHaveValue("Two weeks in Japan next spring");
  await expectNoAxeProblems(page);
  // A pasted story is cut to 80 characters, and the room left is said.
  await note.fill("x".repeat(200));
  await expect(note).toHaveValue("x".repeat(80));
  await expect(page.getByRole("status").filter({ hasText: g.noteFull.replace("{max}", "80") })).toHaveCount(1);
  await note.fill("Two weeks in Japan next spring");
  await page.reload();
  expect(await stored()).toEqual([expect.objectContaining({ kind: "trip", note: "Two weeks in Japan next spring" })]);

  // Later, in Your goals: the same note to change, and a new goal can get one too.
  await page.goto("/budget");
  const notes = page.locator("#main").getByRole("textbox", { name: g.note, exact: true });
  await expect(notes).toHaveCount(1);
  await expect(notes.first()).toHaveValue("Two weeks in Japan next spring");
  await notes.first().fill("Tokyo and Kyoto, April");
  await page.getByRole("button", { name: g.add }).click();
  await expect(notes).toHaveCount(2);
  await notes.nth(1).fill("Something for the car, maybe");
  await expectNoAxeProblems(page);
  await page.reload();
  await expect(notes).toHaveCount(2);
  await expect(notes.first()).toHaveValue("Tokyo and Kyoto, April");
  await expect(notes.nth(1)).toHaveValue("Something for the car, maybe");
  expect((await stored()).map((x: { note?: string }) => x.note)).toEqual(["Tokyo and Kyoto, April", "Something for the car, maybe"]);
});
