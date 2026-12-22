import { expect } from "@playwright/test";
import { test } from "./helpers";
import { DICT, PAGES, expectNoAxeProblems, useLocale, watchErrors, type Locale } from "./helpers";

// Every page, in both languages: it loads, shows a heading, throws no errors,
// and passes axe in a real browser (colour contrast included).
for (const locale of ["en", "fr"] as Locale[]) {
  test.describe(`every page in ${locale === "en" ? "English" : "French"}`, () => {
    for (const path of PAGES) {
      test(path, async ({ page, context, baseURL }) => {
        await useLocale(context, locale, baseURL!);
        const errors = watchErrors(page);
        const res = await page.goto(path);
        expect(res?.status()).toBeLessThan(500);
        await expect(page.locator("html")).toHaveAttribute("lang", locale === "fr" ? "fr-CA" : "en-CA");
        await expect(page.locator("h1").first()).toBeVisible();
        await expect(page.getByRole("link", { name: DICT[locale].feedback.link })).toBeVisible();
        await expectNoAxeProblems(page);
        expect(errors).toEqual([]);
      });
    }
  });
}
