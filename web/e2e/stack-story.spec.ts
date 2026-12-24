import { expect, type Locator, type Page } from "@playwright/test";
import { DICT, expectNoAxeProblems, test, watchErrors } from "./helpers";

// The website's stack story (design step 19, moment 1; Dimitri's Dec 24, 2026 reel): scrubbed to the scroll.
const t = DICT.en;
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const opacity = (el: Locator) => el.evaluate((n) => Number(getComputedStyle(n).opacity));

test("the stack story follows the scroll: the layers land as you scroll down and come apart on the way back", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const story = page.locator("section.stack-story");
  await expect(story).toHaveAttribute("data-scrub", "true");
  await expect(story.getByRole("heading", { name: t.home.storyHeading })).toBeAttached();
  const top = await story.evaluate((n) => n.getBoundingClientRect().top + window.scrollY);
  const span = await story.evaluate((n) => (n as HTMLElement).offsetHeight - window.innerHeight);
  const goals = story.locator('[data-layer="goals"]');
  const check = story.locator('[data-layer="check"]');
  await page.evaluate((y) => window.scrollTo(0, y), top);
  await expect.poll(() => opacity(check)).toBeLessThan(0.05);
  await page.evaluate((y) => window.scrollTo(0, y), top + span);
  await expect.poll(() => opacity(goals)).toBeGreaterThan(0.95);
  await expect.poll(() => opacity(check)).toBeGreaterThan(0.95);
  await page.evaluate((y) => window.scrollTo(0, y), top);
  await expect.poll(() => opacity(goals)).toBeLessThan(0.05);
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("with Reduce motion the stack story is one still frame with every layer and its line", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const story = page.locator("section.stack-story");
  await expect(story).not.toHaveAttribute("data-scrub", "true");
  for (const id of ["check", "payday", "budget", "cards", "goals"] as const) {
    const layer = story.locator(`[data-layer="${id}"]`);
    await expect(layer).toContainText(t.home.storyLines[id]);
    expect(await opacity(layer)).toBe(1);
  }
  await story.scrollIntoViewIfNeeded();
  await expectNoAxeProblems(page);
});
