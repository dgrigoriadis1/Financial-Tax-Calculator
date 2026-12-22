import { expect } from "@playwright/test";
import { brokerageCost, EMPTY_BROKERAGE } from "../lib/brokerage/engine";
import { formatMoney } from "../lib/ui/money";
import { DICT, expectNoAxeProblems, test, watchErrors } from "./helpers";

// The true cost of your brokerage (strategy plan 5.4, item 5): what the person's own setup costs a
// year, split by source, from the one profile. Expected figures come from the same engine the page uses.

const t = DICT.en;
const b = t.brokerage;
const money = (n: number) => formatMoney(n, "en");

test("brokerage cost: a brokerage, conversions and uninvested cash add up by source and stay after a reload", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/tools/brokerage-cost");
  await expect(page.getByRole("heading", { level: 1, name: b.title })).toBeVisible();
  await expect(page.getByTestId("brokerage-none")).toHaveText(b.none);

  await page.locator("#brokerage-which").selectOption("nbdb");
  await page.locator("#brokerage-fx-yearly").fill("10000");
  await page.locator("#brokerage-cash").fill("5000");
  await page.locator("#brokerage-savings-rate").fill("1.5");

  const expected = brokerageCost({
    setup: { ...EMPTY_BROKERAGE, id: "nbdb", cash: 5000 },
    fx: { yearly: 10000, size: 0, own: "" },
    assets: [],
    savingsRate: 1.5,
    province: "QC",
    income: 0,
  });
  // 1.7% of $10,000 at National Bank Direct Brokerage, 1.5% on $5,000 of cash it pays 0% on, and no account fee
  // counted as $100 because nothing is in the net worth accounts yet (under its $20,000 threshold).
  await expect(page.getByTestId("brokerage-total")).toHaveText(b.totalLine.replace("{amount}", money(expected.total)));
  await expect(page.getByTestId("brokerage-fx")).toHaveText(money(170));
  await expect(page.getByTestId("brokerage-cash")).toHaveText(money(75));
  await expect(page.getByTestId("brokerage-account")).toHaveText(money(100));
  await expect(page.getByTestId("brokerage-biggest")).toHaveText(b.biggest.replace("{part}", b.partsLower.fx));
  await expect(page.locator('[data-part="funds"]')).toContainText(b.needs.mer);
  await expect(page.getByRole("link", { name: b.sourceLink.replace("{name}", "National Bank Direct Brokerage") })).toHaveAttribute("href", /nbc\.ca/);
  await expectNoAxeProblems(page);

  // One profile: the conversions show on the net worth page's currency table, and the figures stay after a reload.
  await page.reload();
  await expect(page.locator("#brokerage-fx-yearly")).toHaveValue("10000");
  await expect(page.getByTestId("brokerage-total")).toHaveText(b.totalLine.replace("{amount}", money(expected.total)));
  await page.goto("/net-worth");
  await expect(page.getByRole("spinbutton", { name: t.fx.yearly })).toHaveValue("10000");
  await page.getByRole("link", { name: b.openFrom }).first().click();
  await expect(page).toHaveURL(/\/tools\/brokerage-cost$/);

  // No sideways scroll on a phone.
  await page.setViewportSize({ width: 320, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(errors).toEqual([]);
});
