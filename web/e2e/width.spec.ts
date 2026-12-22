import { expect } from "@playwright/test";
import { test } from "./helpers";
import { PAGES, useLocale } from "./helpers";

// Design direction, Dec 19: never a horizontal scroll, on any device width.
// Wide content scrolls inside its own box; the page itself never does.
const WIDTHS = [320, 375, 390, 430, 768, 1024, 1440, 1920];

test.beforeEach(async ({ context, baseURL }) => {
  await useLocale(context, "fr", baseURL!); // French runs longer, so it's the harder case.
});

for (const path of PAGES) {
  test(`no sideways scroll: ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: WIDTHS[0], height: 800 });
    await page.goto(path);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      const wide = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(wide, `${path} at ${width}px`).toBeLessThanOrEqual(width);
    }
  });
}
