import { expect } from "@playwright/test";
import { test } from "./helpers";
import { DICT, expectNoAxeProblems, useLocale, watchErrors } from "./helpers";

// The floating tab bar on phones (Dimitri, Dec 22, 2026: "This floating pill idea is pretty cool. It's not
// connected to the bottom of the screen. This is obviously only for phones"; design hand-off step 6).

for (const locale of ["en", "fr"] as const) {
  const t = DICT[locale];
  test.describe(`floating tab bar (${locale})`, () => {
    test.beforeEach(async ({ context, baseURL }) => {
      await useLocale(context, locale, baseURL!);
    });

    test("on a phone it floats above the bottom, marks the page you're on and slides to the next tab", async ({ page }) => {
      const errors = watchErrors(page);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto("/dashboard");
      const pill = page.getByRole("navigation", { name: t.tabs.label });
      await expect(pill).toBeVisible();
      const bar = pill.locator(".tab-pill-bar");
      const box = (await bar.boundingBox())!;
      // Not touching the bottom or the sides: 24 px up, 20 px in, 64 px tall.
      expect(844 - (box.y + box.height)).toBeGreaterThanOrEqual(23);
      expect(box.x).toBeGreaterThanOrEqual(19);
      expect(390 - (box.x + box.width)).toBeGreaterThanOrEqual(19);
      expect(Math.round(box.height)).toBe(64);

      const home = pill.getByRole("link", { name: t.tabs.home, exact: true });
      const budget = pill.getByRole("link", { name: t.tabs.budget, exact: true });
      await expect(home).toHaveAttribute("aria-current", "page");
      await expect(budget).not.toHaveAttribute("aria-current", "page");
      for (const id of ["check", "profile"] as const) await expect(pill.getByRole("link", { name: t.tabs[id], exact: true })).toBeVisible();
      await expect(pill.getByRole("button", { name: t.tabs.tools, exact: true })).toBeVisible();
      // Every tab is a 52 by 52 tap area.
      const tap = (await budget.boundingBox())!;
      expect(Math.round(tap.width)).toBe(52);
      expect(Math.round(tap.height)).toBe(52);

      const ink = pill.locator(".tab-pill-ink > span");
      const inkAt = async () => (await ink.boundingBox())!.x;
      const homeBox = (await home.boundingBox())!;
      expect(Math.abs((await inkAt()) - homeBox.x)).toBeLessThan(2);
      await expectNoAxeProblems(page);

      await budget.click();
      await expect(page).toHaveURL(/\/budget$/);
      await expect(budget).toHaveAttribute("aria-current", "page");
      await expect(home).not.toHaveAttribute("aria-current", "page");
      // The ink circle moves under Budget once the 220 ms slide is done.
      await expect.poll(async () => Math.abs((await inkAt()) - tap.x)).toBeLessThan(2);
      await expectNoAxeProblems(page);
      expect(errors).toEqual([]);
    });

    test("Tools opens the list of tools, and a tool opens from it", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto("/check");
      const pill = page.getByRole("navigation", { name: t.tabs.label });
      await expect(pill.getByRole("link", { name: t.tabs.check, exact: true })).toHaveAttribute("aria-current", "page");
      const tools = pill.getByRole("button", { name: t.tabs.tools, exact: true });
      await expect(tools).toHaveAttribute("aria-expanded", "false");
      await tools.click();
      await expect(tools).toHaveAttribute("aria-expanded", "true");
      await expectNoAxeProblems(page);
      await pill.getByRole("link", { name: t.nav.rateChange, exact: true }).click();
      await expect(page).toHaveURL(/\/tools\/rate-change$/);
      await expect(tools).toHaveAttribute("aria-current", "page");
      await expect(tools).toHaveAttribute("aria-expanded", "false");
      // Escape closes the list and puts focus back on Tools.
      await tools.click();
      await page.keyboard.press("Escape");
      await expect(tools).toHaveAttribute("aria-expanded", "false");
      await expect(tools).toBeFocused();
    });

    test("no sideways scroll at 320 px, and the last line of the page clears the pill", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto("/budget");
      const pill = page.getByRole("navigation", { name: t.tabs.label });
      await expect(pill).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      // Scrolled to the very end, the footer's last line sits above the pill.
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const pillTop = (await pill.locator(".tab-pill-bar").boundingBox())!.y;
      const footerBottom = await page.evaluate(() => document.querySelector(".site-footer")!.getBoundingClientRect().bottom);
      expect(footerBottom).toBeLessThanOrEqual(pillTop);
      await expectNoAxeProblems(page);
    });

    test("on a computer the pill is hidden and the top menu stays", async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/dashboard");
      await expect(page.getByRole("navigation", { name: t.tabs.label })).toBeHidden();
      await expect(page.getByRole("navigation", { name: t.nav.menu }).getByRole("link", { name: t.nav.budget, exact: true })).toBeVisible();
    });
  });
}

// Design check of PR 187 (Dec 22, 2026): no pill on setup, sign-in or joining a shared budget, where a tab bar
// invites people to leave halfway; it shows again on the first page after.
test("on a phone the pill is gone on /start, /sign-in and the shared budget's join page, and there on /dashboard", async ({ page, context, baseURL }) => {
  const t = DICT.en;
  await useLocale(context, "en", baseURL!);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/start", "/sign-in", "/budget/shared/join"]) {
    await page.goto(path);
    await expect(page.locator("#main")).toBeVisible();
    await expect(page.getByRole("navigation", { name: t.tabs.label })).toHaveCount(0);
  }
  await page.goto("/dashboard");
  await expect(page.getByRole("navigation", { name: t.tabs.label })).toBeVisible();
});

// Design hand-off step 19 (Dimitri's Dec 24, 2026 reel): the stack is what moves. On a phone the pill tucks below
// the screen while you scroll down and comes back when you scroll up; the Home stack drops in once a visit.
test.describe("scroll and movement (design step 19)", () => {
  test("the pill tucks away on a scroll down and comes back on a scroll up, and never with Reduce motion", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/faq");
    const pill = page.locator("nav.tab-pill");
    await expect(pill).toBeVisible();
    await page.mouse.move(195, 400);
    await page.mouse.wheel(0, 900);
    await expect(pill).toHaveClass(/tucked/);
    await page.mouse.wheel(0, -300);
    await expect(pill).not.toHaveClass(/tucked/);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.mouse.wheel(0, 900);
    await expect(pill).not.toHaveClass(/tucked/);
  });

  test("the Home stack drops in on the first visit only", async ({ page }) => {
    await page.goto("/");
    const layers = page.locator(".home-stack-layers");
    await expect(page.locator("html")).not.toHaveAttribute("data-stack-played", "1");
    if (await layers.first().isVisible()) {
      await expect.poll(() => page.evaluate(() => window.sessionStorage.getItem("anna-stack-dropped"))).toBe("1");
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("data-stack-played", "1");
    }
  });
});
