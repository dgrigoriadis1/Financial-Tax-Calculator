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
