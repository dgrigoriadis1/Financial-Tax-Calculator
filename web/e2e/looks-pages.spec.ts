import { test } from "@playwright/test";
import { LOOK_IDS } from "../lib/ui/looks";
import { PAGES, expectNoAxeProblems, useLocale } from "./helpers";

// Every look on every page, colour contrast included (design direction, Dec 19:
// a look only ships if every page stays readable in it).
for (const look of LOOK_IDS) {
  test(`every page passes axe in ${look}`, async ({ page, context, baseURL }) => {
    test.setTimeout(150_000);
    await useLocale(context, "en", baseURL!);
    await page.addInitScript((id) => window.localStorage.setItem("anna-look", id), look);
    for (const path of PAGES) {
      await page.goto(path);
      await test.expect(page.locator("html"), path).toHaveAttribute("data-look", look);
      await expectNoAxeProblems(page);
    }
  });
}

// Stack Bold, the second style, on a light and a dark look: readable and never wider than a phone.
for (const look of ["glass", "night"] as const) {
  test(`every page passes axe in Stack Bold on ${look}, and fits a 320 px phone`, async ({ page, context, baseURL }) => {
    test.setTimeout(150_000);
    await useLocale(context, "en", baseURL!);
    await page.addInitScript((id) => {
      window.localStorage.setItem("anna-look", id);
      window.localStorage.setItem("anna-style", "bold");
    }, look);
    for (const path of PAGES) {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(path);
      await test.expect(page.locator("html"), path).toHaveAttribute("data-style", "bold");
      await expectNoAxeProblems(page);
      await page.setViewportSize({ width: 320, height: 800 });
      const wide = await page.evaluate(() => document.documentElement.scrollWidth);
      test.expect(wide, `${path} at 320px`).toBeLessThanOrEqual(320);
    }
  });
}
