import { expect } from "@playwright/test";
import { DICT, expectNoAxeProblems, plain, test, useLocale, type Locale } from "./helpers";

// Idea 30 (Dimitri, Dec 21, 2026): settings, account creation, data, customization and the ways to sign in.

for (const locale of ["en", "fr"] as Locale[]) {
  test(`settings shows its five groups and the ways to sign in, email active (${locale})`, async ({ page, context, baseURL }) => {
    await useLocale(context, locale, baseURL!);
    const s = DICT[locale].settings;
    await page.goto("/settings");
    const main = page.locator("#main");
    for (const title of [s.accountTitle, s.signInTitle, s.notificationsTitle, s.displayTitle, s.dataTitle]) {
      await expect(main.getByRole("region", { name: title })).toBeVisible();
    }

    const ways = main.getByRole("region", { name: s.signInTitle });
    await expect(ways.locator('[data-row="email"]')).toContainText(s.methods.email);
    await expect(ways.locator('[data-row="email"]')).toContainText(s.methodActive);
    for (const id of ["google", "apple", "passkey"] as const) {
      await expect(ways.locator(`[data-row="${id}"]`)).toContainText(s.methodLater);
    }
    await expect(ways.getByText(s.methodActive, { exact: true })).toHaveCount(1);

    // Signed out: the device is where everything is kept, and the account row offers sign-in or a new account.
    const data = main.getByRole("region", { name: s.dataTitle });
    await expect(data.locator('[data-row="where"]')).toContainText(plain(s.whereDevice));
    await expect(data.getByRole("button", { name: s.downloadButton })).toBeEnabled();
    await expect(main.getByRole("region", { name: s.accountTitle }).getByRole("link", { name: s.accountSignIn })).toHaveAttribute("href", "/sign-in");

    // Language switches in place.
    const other = DICT[locale === "en" ? "fr" : "en"].settings;
    await main.getByRole("region", { name: s.displayTitle }).getByRole("button", { name: DICT[locale].nav.language }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(other.title);
  });
}

test("settings fits a 320 px phone with no sideways scroll and passes axe", async ({ page, context, baseURL }) => {
  await useLocale(context, "fr", baseURL!);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/settings");
  const widths = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(widths[0]).toBeLessThanOrEqual(widths[1]);
  await expectNoAxeProblems(page);
});
