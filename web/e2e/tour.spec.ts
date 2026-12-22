import { expect, type Page } from "@playwright/test";
import { test } from "./helpers";
import { DICT, expectNoAxeProblems, plain, useLocale, watchErrors, type Locale } from "./helpers";

// The quick tour after setup (Dimitri's idea 33, Dec 22, 2026: "showing a quick 30sec worth of where to tap,
// what it means"; docs/design/onboarding.md, design hand-off step 9). Four tips on Home right after the setup
// questions, one at a time, each lighting up the part it explains. Shown once (kept in the one profile),
// Skip tour or Escape ends it for good, Settings can show it again, and it never blocks the page.

const PROFILE_KEY = "anna_profile_v1";
const saved = (page: Page) => page.evaluate((key) => JSON.parse(window.localStorage.getItem(key) ?? "{}"), PROFILE_KEY);

/** Puts a profile in this browser the way the app keeps it, then opens the page. */
async function seed(page: Page, profile: object, path: string) {
  await page.goto("/faq");
  await page.evaluate(([key, value]) => window.localStorage.setItem(key, value), [PROFILE_KEY, JSON.stringify(profile)] as const);
  await page.goto(path);
}

const DUE = { province: "ON", income: 70000, tour: "due", stacks: { order: ["found", "pay", "budget", "profile"], hidden: [], custom: true, snoozed: {} } };

for (const locale of ["en", "fr"] as Locale[]) {
  const t = DICT[locale];
  const c = t.tour;
  const s = t.start;
  const count = (n: number) => c.count.replace("{n}", String(n)).replace("{total}", "4");

  test.describe(`quick tour (${locale})`, () => {
    test.beforeEach(async ({ context, baseURL }) => {
      await useLocale(context, locale, baseURL!);
    });

    test("right after setup: four tips on Home, Escape skips it for good, and Settings shows it again", async ({ page }) => {
      const errors = watchErrors(page);
      const next = () => page.getByRole("button", { name: s.next, exact: true }).click();
      const skipStep = () => page.getByRole("button", { name: s.skip, exact: true }).click();

      // The setup questions, the quickest way through.
      await page.goto("/start");
      await page.getByLabel(s.help.budget).check();
      await next();
      await expect(page.getByRole("heading", { name: s.provinceHeading })).toBeFocused();
      await skipStep();
      await page.getByRole("textbox", { name: s.payLabel, exact: true }).fill("70000");
      await next();
      for (const heading of [s.freqHeading, s.cardsHeading, s.housingHeading, s.investHeading, s.sharesHeading]) {
        await expect(page.getByRole("heading", { name: heading })).toBeFocused();
        await skipStep();
      }
      await expect(page.getByRole("heading", { name: s.planHeading })).toBeFocused();
      await next();
      await expect(page.getByRole("heading", { name: s.resultHeading })).toBeFocused();
      // The tour waits in the profile until Home opens.
      expect((await saved(page)).tour).toBe("due");
      await page.getByRole("link", { name: s.resultHome }).click();
      await expect(page).toHaveURL(/\/dashboard$/);

      // Tip 1: the stacks, lit, with focus on Next and the lit part named for screen readers.
      const tip = page.getByRole("dialog");
      await expect(tip).toHaveAccessibleName(c.steps.stacks.title);
      await expect(tip).toHaveAccessibleDescription(`${count(1)} ${c.steps.stacks.body} ${c.pointing.replace("{name}", c.steps.stacks.name)}`);
      await expect(tip.getByRole("button", { name: c.next, exact: true })).toBeFocused();
      await expect(tip.getByRole("button", { name: c.skip, exact: true })).toBeVisible();
      await expect(page.locator(".tour-ring")).toBeVisible();
      // The goal questions wait until the tour is done.
      await expect(page.locator("#main").getByRole("heading", { name: t.aims.cardTitle })).toHaveCount(0);
      await expectNoAxeProblems(page);

      // It never blocks the page: neither the dim nor the ring takes taps.
      expect(await page.locator(".tour-ring").evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
      await tip.getByRole("button", { name: c.next, exact: true }).click();
      // Tip 2 on a computer points at the top menu.
      await expect(tip).toHaveAccessibleName(c.steps.navWide.title);
      await expect(tip.getByText(count(2), { exact: true })).toBeVisible();
      await expect(tip.getByRole("button", { name: c.next, exact: true })).toBeFocused();

      // Escape skips the tour, which is stored in the one profile.
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.locator(".tour-ring")).toHaveCount(0);
      expect((await saved(page)).tour).toBe("seen");
      await expect(page.locator("#main").getByRole("heading", { name: t.aims.cardTitle })).toBeVisible();

      // Shown once: after a reload it stays away.
      await page.reload();
      await expect(page.locator("#main").getByRole("heading", { name: t.aims.cardTitle })).toBeVisible();
      await expect(page.getByRole("dialog")).toHaveCount(0);

      // Settings, Make it yours: Show the tour again opens Home on tip 1.
      await page.goto("/settings");
      const group = page.locator('[data-group="display"]');
      await expect(group.getByText(t.settings.tourLabel, { exact: true })).toBeVisible();
      await expectNoAxeProblems(page);
      await group.getByRole("button", { name: t.settings.tourReplay }).click();
      await expect(page).toHaveURL(/\/dashboard$/);
      await expect(tip).toHaveAccessibleName(c.steps.stacks.title);
      for (const id of ["navWide", "arrange", "sources"] as const) {
        await tip.getByRole("button", { name: c.next, exact: true }).click();
        await expect(tip).toHaveAccessibleName(c.steps[id].title);
      }
      // The last tip: Done, with where to replay it in place of Skip tour.
      await expect(tip.getByText(count(4), { exact: true })).toBeVisible();
      await expect(tip.getByText(c.replayHint, { exact: true })).toBeVisible();
      await expect(tip.getByRole("button", { name: c.skip })).toHaveCount(0);
      await expectNoAxeProblems(page);
      await tip.getByRole("button", { name: c.done, exact: true }).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      expect((await saved(page)).tour).toBe("seen");
      expect(errors).toEqual([]);
    });

    test("on a 320 px phone: no sideways scroll, tip 2 sits above the floating pill, and Reduce motion keeps it still", async ({ page }) => {
      const errors = watchErrors(page);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await seed(page, DUE, "/dashboard");
      const tip = page.getByRole("dialog");
      await expect(tip).toHaveAccessibleName(c.steps.stacks.title);
      const fits = async () => {
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
        const box = (await tip.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(320);
      };
      await fits();
      expect(await tip.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
      await expectNoAxeProblems(page);

      await tip.getByRole("button", { name: c.next, exact: true }).click();
      await expect(tip).toHaveAccessibleName(c.steps.nav.title);
      await fits();
      const pill = (await page.locator(".tab-pill-bar").boundingBox())!;
      const box = (await tip.boundingBox())!;
      expect(box.y + box.height).toBeLessThanOrEqual(pill.y);
      // The lit pill is still a working tab bar.
      await expect(page.getByRole("navigation", { name: t.tabs.label }).getByRole("link", { name: t.tabs.budget, exact: true })).toBeVisible();
      await expectNoAxeProblems(page);

      await tip.getByRole("button", { name: c.skip, exact: true }).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await page.reload();
      await expect(page.getByRole("region", { name: plain(t.stacks.label) })).toBeVisible();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
}
