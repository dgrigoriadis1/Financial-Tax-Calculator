import { expect, test } from "@playwright/test";
import { DICT, expectNoAxeProblems, plain, useLocale, watchErrors } from "./helpers";

const t = DICT.en;

test.beforeEach(async ({ context, baseURL }) => {
  await useLocale(context, "en", baseURL!);
});

test("the first Tab stop skips to the page content", async ({ page }) => {
  await page.goto("/check");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: t.nav.skip });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main")).toBeFocused();
});

test("money check: salary and spending give a result, then Was this useful?", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/check");
  await expect(page.getByText(t.check.enterSomething)).toBeVisible();
  await page.getByLabel(t.check.province).selectOption("ON");
  await page.getByLabel(t.check.income).fill("70000");
  await page.getByLabel(t.check.rrsp).fill("5000");
  await expect(page.getByText(t.check.enterSomething)).toBeHidden();
  await expect(page.getByRole("heading", { name: t.check.rrspTitle })).toBeVisible();
  await expect(page.getByRole("group", { name: t.usage.question })).toBeVisible();
  await page.getByRole("button", { name: t.usage.no, exact: true }).click();
  await expect(page.getByRole("group", { name: t.usage.question }).getByRole("status")).toContainText(t.usage.thanks);
  await expect(page.getByRole("link", { name: t.usage.tellUs })).toHaveAttribute("href", "/feedback?from=%2Fcheck");
  await expectNoAxeProblems(page);
  expect(errors).toEqual([]);
});

test("the money check's answers carry over to the tax calculator", async ({ page }) => {
  await page.goto("/check");
  await page.getByLabel(t.check.income).fill("82000");
  await page.goto("/tools/tax-calculator");
  await expect(page.getByLabel(t.fields.employment)).toHaveValue("82000");
  await expect(page.getByRole("heading", { name: t.tax.results })).toBeVisible();
  await expectNoAxeProblems(page);
});

test("budget: add a cost, then remove it by its name", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/budget");
  await page.getByRole("button", { name: t.budget.addCost }).click();
  const remove = page.getByRole("button", { name: `${t.budget.remove}: ${t.budget.newCostName}` });
  await expect(remove).toBeVisible();
  await expectNoAxeProblems(page);
  await remove.click();
  await expect(remove).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("benefits: an income shows what you may qualify for", async ({ page }) => {
  await page.goto("/tools/benefits");
  await expect(page.getByText(t.benefits.needIncome)).toBeVisible();
  await page.getByLabel(t.benefits.income).fill("30000");
  await expect(page.getByText(t.benefits.needIncome)).toBeHidden();
  await expect(page.getByRole("group", { name: t.usage.question })).toBeVisible();
  await expectNoAxeProblems(page);
});

test("the language switch shows the page in French", async ({ page }) => {
  await page.goto("/check");
  await page.getByRole("button", { name: "Français" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(plain(DICT.fr.check.title));
});
