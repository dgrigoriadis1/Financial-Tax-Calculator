import { expect } from "@playwright/test";
import { estimateCredit, EMPTY_CREDIT, MIN_KNOWN } from "../lib/credit/estimate";
import { DICT, expectNoAxeProblems, test, watchErrors } from "./helpers";

// One app, not separate sites (Dimitri, Dec 14 and Dec 21, 2026): this week's tools read the profile
// and link to the tools that feed them or that they feed. Version 3.52.

const t = DICT.en;

test("credit picture links both ways with card timing, cards, Next $1,000 and debts, and reads cards from the profile", async ({ page }) => {
  const errors = watchErrors(page);

  // A card typed on What you own and owe: its timing block links to the credit picture.
  await page.goto("/net-worth");
  await page.getByRole("button", { name: t.next.addDebt }).click();
  await page.getByLabel(t.next.balance).fill("4800");
  await page.getByLabel(t.credit.limit).fill("5000");
  const toPicture = page.getByRole("link", { name: t.stacks.creditOpen, exact: true });
  await expect(toPicture).toHaveAttribute("href", "/tools/credit-score");
  await toPicture.click();

  // The credit picture reads the same card; nothing is asked again.
  await expect(page.getByRole("heading", { level: 1, name: t.creditScore.title })).toBeVisible();
  await expect(page.getByLabel(t.credit.limit)).toHaveValue("5000");
  const est = estimateCredit(EMPTY_CREDIT, [{ kind: "card", balance: 4800, rate: 0, limit: 5000 }]);
  if (est.known >= MIN_KNOWN) {
    await expect(page.getByTestId("credit-range")).toBeVisible();
  }
  // No link to itself under the card timing on its own page.
  await expect(page.getByRole("link", { name: t.stacks.creditOpen, exact: true })).toHaveCount(0);

  const related = page.getByTestId("credit-related");
  await expect(related.getByRole("link", { name: t.creditScore.relatedTiming })).toHaveAttribute("href", "/budget#coming-up");
  await expect(related.getByRole("link", { name: t.nav.creditCards })).toHaveAttribute("href", "/tools/credit-cards");
  await expect(related.getByRole("link", { name: t.nav.next1000 })).toHaveAttribute("href", "/tools/next-1000");
  await expect(related.getByRole("link", { name: t.nav.netWorth })).toHaveAttribute("href", "/net-worth");
  await expectNoAxeProblems(page);

  // The card optimizer and Next $1,000 lead back to it too.
  await page.goto("/tools/credit-cards");
  await expect(page.getByRole("link", { name: t.stacks.creditOpen, exact: true })).toHaveAttribute("href", "/tools/credit-score");
  await page.goto("/tools/next-1000");
  await expect(page.getByRole("link", { name: t.stacks.creditOpen, exact: true })).toHaveAttribute("href", "/tools/credit-score");
  expect(errors).toEqual([]);
});

test("brokerage cost points at each part's own section, and goals and Next $1,000 link to each other", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/tools/brokerage-cost");
  await expect(page.getByRole("link", { name: t.fx.title, exact: true })).toHaveAttribute("href", "/net-worth#currency-cost");
  await expect(page.getByRole("link", { name: t.cash.title, exact: true })).toHaveAttribute("href", "/check#idle-cash");
  await expect(page.getByRole("link", { name: t.worth.feesTitle, exact: true })).toHaveAttribute("href", "/net-worth#fees-check");
  await page.goto("/net-worth");
  await expect(page.locator("#currency-cost")).toHaveText(t.fx.title);

  await page.goto("/budget");
  const goals = page.locator("#goals").locator("..");
  await expect(goals.getByRole("link", { name: t.nav.next1000 })).toHaveAttribute("href", "/tools/next-1000");
  await page.goto("/tools/next-1000");
  await expect(page.getByRole("link", { name: t.dash.goalsOpen })).toHaveAttribute("href", "/budget#goals");
  expect(errors).toEqual([]);
});
