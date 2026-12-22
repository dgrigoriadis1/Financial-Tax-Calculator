import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./helpers";
import { DICT, expectNoAxeProblems, plain, useLocale, watchErrors, type Locale } from "./helpers";

// The quick tour after setup (Dimitri's idea 33, Dec 22, 2026: "showing a quick 30sec worth of where to tap,
// what it means"). Design hand-off step 9 is the source of truth: four tips on Home right after the setup
// questions (Your stacks, What's left, Get around, Your profile), "1 of 4" at the top right, Skip tour and Next,
// Done on the last with "Replay any time in Settings". Shown once (kept in the one profile), Escape ends it for
// good, Settings replays it, and the lit part stays tappable.

const PROFILE_KEY = "anna_profile_v1";
const saved = (page: Page) => page.evaluate((key) => JSON.parse(window.localStorage.getItem(key) ?? "{}"), PROFILE_KEY);

/** Puts a profile in this browser the way the app keeps it, then opens the page. */
async function seed(page: Page, profile: object, path: string) {
  await page.goto("/faq");
  await page.evaluate(([key, value]) => window.localStorage.setItem(key, value), [PROFILE_KEY, JSON.stringify(profile)] as const);
  await page.goto(path);
}

/** The ring sits on the part a tip explains (within a pixel or two, once it has moved there). */
async function litOn(page: Page, part: Locator) {
  await expect
    .poll(async () => {
      const [ring, box] = [await page.locator(".tour-ring").boundingBox(), await part.boundingBox()];
      if (!ring || !box) return Infinity;
      return Math.max(Math.abs(ring.x - box.x), Math.abs(ring.y - box.y), Math.abs(ring.width - box.width), Math.abs(ring.height - box.height));
    })
    .toBeLessThanOrEqual(2);
}

const STACKS = { order: ["found", "pay", "budget", "profile"], hidden: [], custom: true, snoozed: {} };
const DUE = { province: "ON", income: 70000, tour: "due", stacks: STACKS };
const NO_BUDGET = { ...DUE, stacks: { ...STACKS, order: ["found", "pay", "profile"], hidden: ["budget"] } };

for (const locale of ["en", "fr"] as Locale[]) {
  const t = DICT[locale];
  const c = t.tour;
  const s = t.start;
  const count = (n: number, total = 4) => c.count.replace("{n}", String(n)).replace("{total}", String(total));
  const lit = (name: string) => c.pointing.replace("{name}", name);

  test.describe(`quick tour (${locale})`, () => {
    test.beforeEach(async ({ context, baseURL }) => {
      await useLocale(context, locale, baseURL!);
    });

    test("right after setup: step 9's tips on Home, Escape skips it for good, and Settings replays it", async ({ page }) => {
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

      // Tip 1: the first stack, lit, with focus on Next and the lit part named for screen readers.
      const tip = page.getByRole("dialog");
      const stacks = page.locator('[data-tour="stacks"] .stack');
      await expect(tip).toHaveAccessibleName(c.steps.stacks.title);
      await expect(tip).toHaveAccessibleDescription(`${count(1)} ${c.steps.stacks.body} ${lit(c.steps.stacks.name)}`);
      await expect(tip.getByRole("button", { name: c.next, exact: true })).toBeFocused();
      await expect(tip.getByRole("button", { name: c.skip, exact: true })).toBeVisible();
      await litOn(page, stacks.first());
      // The goal questions wait until the tour is done.
      await expect(page.locator("#main").getByRole("heading", { name: t.aims.cardTitle })).toHaveCount(0);
      await expectNoAxeProblems(page);

      // Step 9's look on a computer: a 360 px white card with 18 px corners and a 44 px ink Next pill.
      // Where the browser draws squircle corners (design step 12), the radius is 1.4 times larger so it reads the same.
      const look = await tip.evaluate((el) => {
        const cs = getComputedStyle(el);
        const nextButton = el.querySelector(".tour-next")!;
        return { width: Math.round(el.getBoundingClientRect().width), radius: cs.borderTopLeftRadius, padding: cs.paddingTop, bg: cs.backgroundColor, next: Math.round(nextButton.getBoundingClientRect().height) };
      });
      const squircle = await page.evaluate(() => CSS.supports("corner-shape", "squircle"));
      expect(look).toEqual({ width: 360, radius: squircle ? "25.2px" : "18px", padding: "16px", bg: "rgb(255, 255, 255)", next: 44 });
      // The counter sits at the top right, across from the title.
      const [titleBox, countBox] = [await tip.locator(".tour-title").boundingBox(), await tip.locator(".tour-count").boundingBox()];
      expect(countBox!.x).toBeGreaterThan(titleBox!.x + titleBox!.width);
      // It never blocks the page: neither the dim nor the ring takes taps.
      expect(await page.locator(".tour-ring").evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");

      // Tip 2: the Budget stack.
      await tip.getByRole("button", { name: c.next, exact: true }).click();
      await expect(tip).toHaveAccessibleName(c.steps.budget.title);
      await expect(tip.getByText(count(2), { exact: true })).toBeVisible();
      await expect(tip.getByRole("button", { name: c.next, exact: true })).toBeFocused();
      await litOn(page, page.locator('[data-tour="stacks"] .stack[data-stack="budget"]'));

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

      // Settings, Make it yours: Replay the tour opens Home on tip 1.
      await page.goto("/settings");
      const group = page.locator('[data-group="display"]');
      await expect(group.getByText(t.settings.tourLabel, { exact: true })).toBeVisible();
      await expectNoAxeProblems(page);
      await group.getByRole("button", { name: t.settings.tourReplay }).click();
      await expect(page).toHaveURL(/\/dashboard$/);
      await expect(tip).toHaveAccessibleName(c.steps.stacks.title);
      for (const id of ["budget", "navWide", "profileWide"] as const) {
        await tip.getByRole("button", { name: c.next, exact: true }).click();
        await expect(tip).toHaveAccessibleName(c.steps[id].title);
      }
      // On a computer the last tip lights up the Profile link in the top menu.
      await expect(tip).toHaveAccessibleDescription(`${count(4)} ${c.steps.profileWide.body} ${lit(c.steps.profileWide.name)}`);
      await litOn(page, page.locator(".site-header").getByRole("link", { name: t.tabs.profile, exact: true }));
      // The last tip: Done, with where to replay it in place of Skip tour.
      await expect(tip.getByText(c.replayHint, { exact: true })).toBeVisible();
      await expect(tip.getByRole("button", { name: c.skip })).toHaveCount(0);
      await expectNoAxeProblems(page);
      await tip.getByRole("button", { name: c.done, exact: true }).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      expect((await saved(page)).tour).toBe("seen");
      expect(errors).toEqual([]);
    });

    test("on a 320 px phone: tapping the lit part moves on, the pill and its Profile tab are lit, no sideways scroll, Reduce motion keeps it still", async ({ page }) => {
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
      expect(await page.locator(".tour-ring").evaluate((el) => getComputedStyle(el).transitionProperty)).toBe("none");
      await expectNoAxeProblems(page);

      // Tapping the lit stack moves to the next tip (a tap on the part itself; the tip may sit over its middle on a short phone).
      await page.locator('[data-tour="stacks"] .stack').first().dispatchEvent("click");
      await expect(tip).toHaveAccessibleName(c.steps.budget.title);
      await litOn(page, page.locator('[data-tour="stacks"] .stack[data-stack="budget"]'));
      await fits();

      await tip.getByRole("button", { name: c.next, exact: true }).click();
      await expect(tip).toHaveAccessibleName(c.steps.nav.title);
      await fits();
      const pill = (await page.locator(".tab-pill-bar").boundingBox())!;
      const above = (await tip.boundingBox())!;
      expect(above.y + above.height).toBeLessThanOrEqual(pill.y);
      // The lit pill is still a working tab bar.
      await expect(page.getByRole("navigation", { name: t.tabs.label }).getByRole("link", { name: t.tabs.budget, exact: true })).toBeVisible();
      await expectNoAxeProblems(page);

      await tip.getByRole("button", { name: c.next, exact: true }).click();
      await expect(tip).toHaveAccessibleName(c.steps.profile.title);
      await expect(tip).toHaveAccessibleDescription(`${count(4)} ${c.steps.profile.body} ${lit(c.steps.profile.name)}`);
      await litOn(page, page.locator('.tab-pill-bar [data-tab="profile"]'));
      await fits();
      await expect(tip.getByText(c.replayHint, { exact: true })).toBeVisible();
      await tip.getByRole("button", { name: c.done, exact: true }).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await page.reload();
      await expect(page.locator("div.stacks[role=region]")).toBeVisible();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test("with no Budget stack on Home the Budget tip is left out and it counts 1 of 3", async ({ page }) => {
      const errors = watchErrors(page);
      await seed(page, NO_BUDGET, "/dashboard");
      const tip = page.getByRole("dialog");
      await expect(tip).toHaveAccessibleName(c.steps.stacks.title);
      await expect(tip.getByText(count(1, 3), { exact: true })).toBeVisible();
      for (const [id, n] of [["navWide", 2], ["profileWide", 3]] as const) {
        await tip.getByRole("button", { name: c.next, exact: true }).click();
        await expect(tip).toHaveAccessibleName(c.steps[id].title);
        await expect(tip.getByText(count(n, 3), { exact: true })).toBeVisible();
      }
      await tip.getByRole("button", { name: c.done, exact: true }).click();
      expect((await saved(page)).tour).toBe("seen");
      expect(errors).toEqual([]);
    });
  });
}
