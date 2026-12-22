import { expect, type Page } from "@playwright/test";
import { test } from "./helpers";
import { DICT, expectNoAxeProblems, plain, useLocale, waitForSettled, watchErrors } from "./helpers";

// Design hand-off step 10 (Dec 22, 2026): the opening screen on a phone, the computer website hero with no phone,
// and the wide app layout on an iPad held sideways. Every figure is a sample for one made-up person, worked out by
// Anna's engines (unit tests in tests/opening.test.ts); these check the screens in a real browser.

const box = async (page: Page, selector: string) => (await page.locator(selector).first().boundingBox())!;
/** Puts a profile in this browser the way the app keeps it, so Home has stacks to show. */
async function seedIncome(page: Page) {
  await page.goto("/faq");
  await page.evaluate(() => window.localStorage.setItem("anna_profile_v1", JSON.stringify({ income: 70000, province: "QC" })));
}
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

for (const locale of ["en", "fr"] as const) {
  const t = DICT[locale];
  const o = t.opening;

  test.describe(`first screen (${locale})`, () => {
    test.beforeEach(async ({ context, baseURL }) => {
      await useLocale(context, locale, baseURL!);
    });

    test("on a phone: the white logo, the phone, the slogan, then Start; Start works at once", async ({ page }) => {
      const errors = watchErrors(page);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto("/");
      const logo = page.locator(".opening-logo");
      const device = page.locator(".opening-device");
      const slogan = page.getByRole("heading", { level: 1, name: t.brand.slogan });
      const start = page.getByRole("link", { name: o.start, exact: true });
      await expect(logo).toBeVisible();
      await expect(device).toBeVisible();
      await expect(slogan).toBeVisible();
      await expect(start).toBeVisible();
      await expect(page.getByRole("link", { name: plain(o.signIn), exact: true })).toHaveAttribute("href", "/sign-in");
      // No computer hero on a phone.
      await expect(page.locator(".hero-side")).toBeHidden();

      // Top to bottom: logo (44 px tall), phone, slogan, Start; Start clear of the floating pill.
      const [l, d, s, st, pill] = [await box(page, ".opening-logo-svg"), await box(page, ".opening-device"), await slogan.boundingBox(), await start.boundingBox(), await box(page, ".tab-pill-bar")];
      expect(Math.round(l.height)).toBe(44);
      expect(l.y + l.height).toBeLessThanOrEqual(d.y);
      expect(d.y + d.height).toBeLessThanOrEqual(s!.y);
      expect(s!.y + s!.height).toBeLessThanOrEqual(st!.y);
      expect(st!.y + st!.height).toBeLessThanOrEqual(pill.y);

      // The phone screen is never under the wash: what's drawn at its centre is the phone itself.
      const onTop = await page.evaluate(([x, y]) => Boolean(document.elementFromPoint(x, y)?.closest(".opening-device")), [d.x + d.width / 2, d.y + d.height / 2]);
      expect(onTop).toBe(true);
      await expect(device).toHaveAttribute("data-screen", "payday");
      await expect(device.locator('[data-page="payday"]')).toBeVisible();
      await expectNoAxeProblems(page);
      expect(await sideways(page)).toBeLessThanOrEqual(0);

      await start.click();
      await expect(page).toHaveURL(/\/start$/);
      expect(errors).toEqual([]);
    });

    test("on a phone the screen changes with each cut, about every 3 s: Payday, then Money check", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto("/");
      const device = page.locator(".opening-device");
      await expect(device).toHaveAttribute("data-screen", "payday");
      await expect(device).toHaveAttribute("data-screen", "check", { timeout: 6000 });
      await expect(device.locator('[data-page="check"]')).toBeVisible();
      await expect(device.locator('[data-page="check"] .opening-screen-big')).toContainText("$");
    });

    test("Reduce motion and data saver keep one still, the phone on Payday", async ({ page, context }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await page.waitForTimeout(3600);
      const device = page.locator(".opening-device");
      await expect(device).toHaveAttribute("data-screen", "payday");
      await expect(device.locator('[data-page="check"]')).toBeHidden();
      await expect(page.locator("video")).toHaveCount(0);
      await expectNoAxeProblems(page);

      // Data saver, with motion allowed: still one still.
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await context.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true }, configurable: true }));
      await page.goto("/");
      await page.waitForTimeout(3600);
      await expect(device).toHaveAttribute("data-screen", "payday");
    });

    test("on a computer: no phone; the slogan low on the left at 56 px; arrow keys, drag and scroll turn and open the stack", async ({ page }) => {
      const errors = watchErrors(page);
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto("/");
      await expect(page.locator(".opening-device")).toBeHidden();
      const slogan = page.getByRole("heading", { level: 1, name: t.brand.slogan });
      await expect(slogan).toHaveCSS("font-size", "56px");
      await expect(page.getByRole("link", { name: o.start, exact: true })).toBeVisible();
      await expect(page.getByRole("link", { name: plain(o.signIn), exact: true })).toBeVisible();
      const stack = page.getByRole("group", { name: plain(o.stackLabel) });
      await expect(stack).toBeVisible();
      await expect(page.getByText(o.hint)).toBeVisible();
      await waitForSettled(page);
      const [s, k] = [await slogan.boundingBox(), await stack.boundingBox()];
      expect(s!.x + s!.width).toBeLessThanOrEqual(k!.x + 1);

      // Scroll over the stack opens it up; the page stays put until it's fully open.
      await expect(stack).toHaveAttribute("data-fan", "0.00");
      await page.mouse.move(k!.x + k!.width / 4, k!.y + k!.height - 40);
      await page.mouse.wheel(0, 200);
      await expect(stack).toHaveAttribute("data-fan", "0.50");
      expect(await page.evaluate(() => window.scrollY)).toBe(0);

      // Drag turns it.
      await page.mouse.down();
      await page.mouse.move(k!.x + k!.width / 4 + 90, k!.y + k!.height - 40, { steps: 6 });
      await page.mouse.up();
      await expect(stack).not.toHaveAttribute("data-turn", "0");

      // Arrow keys: up opens, right turns.
      await stack.focus();
      await page.keyboard.press("Home");
      await expect(stack).toHaveAttribute("data-fan", "0.00");
      for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowUp");
      await expect(stack).toHaveAttribute("data-fan", "1.00");
      const before = Number(await stack.getAttribute("data-turn"));
      await page.keyboard.press("ArrowRight");
      await expect(stack).toHaveAttribute("data-turn", String(((before + 15 + 540) % 360) - 180));

      // Each layer names its part with a sample figure.
      for (const id of ["check", "payday", "budget", "cards", "goals"] as const) {
        await expect(stack.getByRole("button", { name: new RegExp(`^${o.layers[id].name}`) })).toBeVisible();
      }
      await expect(stack.getByRole("button", { name: new RegExp(`^${o.layers.payday.name}`) })).toContainText("$");
      await waitForSettled(page);
      await expectNoAxeProblems(page);
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });

    test("on a computer a layer opens its sample view, with Make my own and Back to the stack", async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto("/");
      const stack = page.getByRole("group", { name: plain(o.stackLabel) });
      await stack.focus();
      await page.keyboard.press("End");
      const layer = stack.getByRole("button", { name: new RegExp(`^${o.layers.budget.name}`) });
      await layer.focus();
      await page.keyboard.press("Enter");
      const title = page.getByRole("heading", { level: 2, name: o.layers.budget.name, exact: true });
      await expect(title).toBeFocused();
      await expect(page.locator(".hero-view-tag")).toHaveText(o.sample);
      await expect(page.getByRole("link", { name: o.makeMine, exact: true })).toHaveAttribute("href", "/start");
      await expect(stack).toBeHidden();
      await waitForSettled(page);
      await expectNoAxeProblems(page);
      await page.getByRole("button", { name: o.back, exact: true }).click();
      await expect(stack).toBeVisible();
      await expect(layer).toBeFocused();

      // Escape goes back too.
      await page.keyboard.press("Enter");
      await expect(title).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(layer).toBeFocused();
    });

    test("on a computer with Reduce motion: the stack stands still, the five parts listed beside it as links", async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await expect(page.getByRole("group", { name: plain(o.stackLabel) })).toBeHidden();
      await expect(page.locator(".hero-name")).toBeHidden();
      const list = page.getByRole("list", { name: plain(o.stillLabel) });
      await expect(list).toBeVisible();
      await expect(list.getByRole("link")).toHaveCount(5);
      await expect(list.getByRole("link", { name: new RegExp(`^${o.layers.cards.name}`) })).toHaveAttribute("href", "/tools/credit-cards");
      await expectNoAxeProblems(page);
    });

    test("no sideways scroll at 320 px, on the first screen and Home", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      for (const path of ["/", "/dashboard"]) {
        await page.goto(path);
        expect(await sideways(page), path).toBeLessThanOrEqual(0);
      }
      await expect(page.locator(".stacks-index")).toBeHidden();
    });
  });

  test.describe(`iPad held sideways (${locale})`, () => {
    test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });
    test.beforeEach(async ({ context, baseURL }) => {
      await useLocale(context, locale, baseURL!);
    });

    test("Home lists the stacks on the left and opens the tapped one on the right, with the pill centred and 420 px wide", async ({ page }) => {
      const errors = watchErrors(page);
      await seedIncome(page);
      await page.goto("/dashboard");
      expect(await page.evaluate(() => window.matchMedia("(pointer: coarse)").matches)).toBe(true);
      const bar = page.locator(".tab-pill-bar");
      await expect(bar).toBeVisible();
      const b = (await bar.boundingBox())!;
      expect(Math.round(b.width)).toBe(420);
      expect(Math.abs(b.x + b.width / 2 - 590)).toBeLessThanOrEqual(1);
      expect(820 - (b.y + b.height)).toBeGreaterThanOrEqual(23);

      const list = page.getByRole("list", { name: t.stacks.pick });
      await expect(list).toBeVisible();
      expect(Math.round((await list.boundingBox())!.width)).toBe(360);
      const items = list.getByRole("button");
      expect(await items.count()).toBeGreaterThan(1);
      await expect(items.first()).toHaveAttribute("aria-pressed", "true");
      const stacks = page.locator(".stacks > .stack");
      await expect(stacks.filter({ visible: true })).toHaveCount(1);
      const second = await items.nth(1).getAttribute("aria-controls");
      await items.nth(1).tap();
      await expect(items.nth(1)).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(`#${second}`)).toBeVisible();
      await expect(stacks.filter({ visible: true })).toHaveCount(1);
      // Wider than a phone, so the list sits left of the open stack.
      expect((await list.boundingBox())!.x + 360).toBeLessThanOrEqual((await page.locator(`#${second}`).boundingBox())!.x);
      await expectNoAxeProblems(page);
      expect(await sideways(page)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });

    test("the first screen is the computer hero, with no phone", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator(".opening-device")).toBeHidden();
      await expect(page.getByRole("group", { name: plain(o.stackLabel) })).toBeVisible();
      expect(await sideways(page)).toBeLessThanOrEqual(0);
    });
  });

  test.describe(`iPad upright (${locale})`, () => {
    test.use({ viewport: { width: 834, height: 1194 }, hasTouch: true, isMobile: true });
    test.beforeEach(async ({ context, baseURL }) => {
      await useLocale(context, locale, baseURL!);
    });

    test("keeps the phone layout with wider margins", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator(".opening-device")).toBeVisible();
      await expect(page.locator(".tab-pill-bar")).toBeVisible();
      await seedIncome(page);
      await page.goto("/dashboard");
      await expect(page.locator(".stacks-index")).toBeHidden();
      await expect(page.locator("main .wrap")).toHaveCSS("padding-left", "32px");
      expect(await sideways(page)).toBeLessThanOrEqual(0);
    });
  });
}
