import { expect } from "@playwright/test";
import { estimateCredit, EMPTY_CREDIT } from "../lib/credit/estimate";
import { DICT, expectNoAxeProblems, plain, test, watchErrors } from "./helpers";

// Idea 28 (Dimitri, Dec 21, 2026): the credit picture. An estimated range from the profile,
// the factor that weighs most, the free bureau reports, and the person's own score shown first.
// Expected figures come from the same engine the page uses.

const t = DICT.en;
const c = t.creditScore;

test("credit picture: answers give a range, a full card weighs most, and an added score shows first", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/tools/credit-score");
  await expect(page.getByRole("heading", { level: 1, name: c.title })).toBeVisible();
  await expect(page.getByTestId("credit-need-more")).toHaveText(c.needMore);
  await expect(page.getByRole("link", { name: c.equifaxReport })).toHaveAttribute("href", /equifax\.ca/);
  await expect(page.getByRole("link", { name: c.transunionReport })).toHaveAttribute("href", /transunion\.ca/);

  await page.locator("#credit-late").selectOption("never");
  await page.locator("#credit-oldest").fill("8");
  await page.locator("#credit-inquiries").fill("1");
  const noCards = estimateCredit({ ...EMPTY_CREDIT, late: "never", oldestYears: 8, inquiries: 1 }, []);
  await expect(page.getByTestId("credit-range")).toHaveText(c.estimateLine.replace("{low}", String(noCards.low)).replace("{high}", String(noCards.high)));

  // A card used close to its limit: the same list as What you own and owe.
  await page.getByRole("button", { name: t.next.addDebt }).click();
  await page.getByLabel(t.next.balance).fill("4800");
  await page.getByLabel(t.credit.limit).fill("5000");
  const full = estimateCredit({ ...EMPTY_CREDIT, late: "never", oldestYears: 8, inquiries: 1 }, [{ kind: "card", balance: 4800, rate: 0, limit: 5000 }]);
  expect(full.lead?.id).toBe("utilization");
  await expect(page.getByTestId("credit-range")).toHaveText(c.estimateLine.replace("{low}", String(full.low)).replace("{high}", String(full.high)));
  await expect(page.getByTestId("credit-lead")).toContainText(c.factorsLower.utilization);
  await expect(page.locator('[data-factor="utilization"] .badge')).toHaveText(c.tags.holdsDownMost);
  await expectNoAxeProblems(page);

  // Their own score goes first, with the estimate after it, and stays after a reload (it's in the profile).
  await page.locator("#credit-own-score").fill("742");
  await page.locator("#credit-own-score").blur();
  await expect(page.getByTestId("credit-own")).toHaveText("742");
  await page.locator("#credit-own-from").selectOption("transunion");
  await page.reload();
  await expect(page.getByTestId("credit-own")).toHaveText("742");
  await expect(page.getByText(plain(c.estimateSecondary).replace("{low}", String(full.low)).replace("{high}", String(full.high)))).toBeVisible();
  await page.getByRole("button", { name: c.clearScore }).click();
  await expect(page.getByTestId("credit-range")).toBeVisible();

  // No sideways scroll on a phone.
  await page.setViewportSize({ width: 320, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(errors).toEqual([]);
});
