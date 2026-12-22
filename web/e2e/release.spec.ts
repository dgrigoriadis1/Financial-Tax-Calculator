import { expect, type Page } from "@playwright/test";
import { test } from "./helpers";
import { DICT, PAGES, useLocale, watchErrors, type Locale } from "./helpers";

// The release test (docs/RESILIENCE.md, "Release test"; backlog item 27; Dimitri, Dec 21, 2026:
// "Check the captions here to see what is needed"). Not "does Anna work" but "where does it break",
// over the whole app, in its six areas. Each test names its area and the resilience cases it covers.
// Run before going public and before any big release: `npm run build && npx playwright test release`.
//
// Some items need a live site with real accounts (an email sign-in, a second person, a database that
// can be slowed or stopped). They are listed below as skipped tests, so the report shows them as not
// checked here; the tester runs them by hand on the live preview and writes the result in
// docs/STATUS.md under item 27 (Scenario, Expected, Actual, Risk, Test).

const PROFILE_KEY = "anna_profile_v1";
const LOCALES: Locale[] = ["en", "fr"];

async function seed(page: Page, profile: unknown) {
  await page.goto("/faq");
  await page.evaluate(([key, value]) => window.localStorage.setItem(key, value), [PROFILE_KEY, JSON.stringify(profile)] as const);
}
const saved = (page: Page) => page.evaluate((key) => JSON.parse(window.localStorage.getItem(key) ?? "{}"), PROFILE_KEY);

/** Opens a page and checks it is whole: a heading, no uncaught error, no sideways scroll. */
async function opensWhole(page: Page, path: string, errors: string[]) {
  const res = await page.goto(path);
  expect(res?.status(), path).toBeLessThan(500);
  await expect(page.locator("#main h1").first(), path).toBeVisible();
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(wide, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
  expect(errors, path).toEqual([]);
}

for (const locale of LOCALES) {
  const t = DICT[locale];

  test.describe(`release test (${locale})`, () => {
    test.beforeEach(async ({ context, baseURL }) => {
      await useLocale(context, locale, baseURL!);
    });

    test("area 1, empty states: a new visitor with nothing saved gets every page whole", async ({ page }) => {
      test.setTimeout(180_000);
      const errors = watchErrors(page);
      await page.setViewportSize({ width: 320, height: 800 });
      for (const path of PAGES) await opensWhole(page, path, errors);
    });

    test("area 1, empty states (case 10): everything deleted, an old link and a removed item", async ({ page }) => {
      test.setTimeout(60_000);
      const errors = watchErrors(page);
      await seed(page, { province: "ON", income: 70000, budget: { bills: [{ id: "a1", name: "Rent", amount: 1500, every: "month", day: 1, month: 1 }] } });
      await page.goto("/budget");
      await page.evaluate(() => window.localStorage.clear());
      for (const path of ["/dashboard", "/budget", "/net-worth", "/summary"]) await opensWhole(page, path, errors);
      // A link to a page that isn't there: a friendly page with a way back, not a crash.
      const gone = await page.goto("/tools/a-tool-that-was-removed");
      expect(gone?.status()).toBe(404);
      await expect(page.getByRole("link", { name: /Dashboard/ }).first()).toBeVisible();
      // An invite link that's broken or used up.
      await opensWhole(page, "/budget/shared/join?token=not-a-real-token", errors);
    });

    test("area 2, invalid input (cases 6 and 13): wrong formats and odd query strings", async ({ page }) => {
      test.setTimeout(60_000);
      const errors = watchErrors(page);
      for (const path of ["/tools/tax-calculator?year=abc", "/feedback?from=javascript:alert(1)", "/sign-in?link=%00%ff", `/budget/shared/join?token=${"x".repeat(5000)}`]) {
        await opensWhole(page, path, errors);
      }
      // A stored profile that isn't valid JSON loads as empty.
      await page.goto("/faq");
      await page.evaluate((key) => window.localStorage.setItem(key, "{not json"), PROFILE_KEY);
      await opensWhole(page, "/dashboard", errors);
    });

    test("area 3, interrupted flows (cases 1 and 14): offline mid-edit, then closed and opened again", async ({ page, context }) => {
      const errors = watchErrors(page);
      await page.goto("/budget");
      const main = page.locator("#main");
      await context.setOffline(true);
      await main.getByRole("button", { name: t.budget.addCost }).click();
      await main.getByLabel(t.budget.name, { exact: true }).first().fill("Hydro");
      await context.setOffline(false);
      await expect.poll(async () => (await saved(page)).budget?.bills?.[0]?.name).toBe("Hydro");
      await page.close();
      const again = await context.newPage();
      await again.goto("/budget");
      await expect(again.locator("#main").getByLabel(t.budget.name, { exact: true }).first()).toHaveValue("Hydro");
      expect(errors).toEqual([]);
    });

    test("area 4, repeated actions (case 6): double taps, refreshes and the same change twice", async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto("/check");
      const main = page.locator("#main");
      const income = main.getByLabel(t.check.income);
      await income.fill("70000");
      await income.fill("70000");
      for (let i = 0; i < 3; i += 1) await page.reload();
      await expect(page.locator("#main").getByLabel(t.check.income)).toHaveValue("70000");
      expect((await saved(page)).income).toBe(70000);
      // Two quick taps on Add a cost add two costs, each once, and nothing breaks.
      await page.goto("/budget");
      const add = page.locator("#main").getByRole("button", { name: t.budget.addCost });
      await add.click();
      await add.click();
      await expect.poll(async () => (await saved(page)).budget?.bills?.length).toBe(2);
      expect(errors).toEqual([]);
    });

    test("area 5, stale states: a profile saved by an older version of Anna still loads", async ({ page }) => {
      test.setTimeout(60_000);
      const errors = watchErrors(page);
      // An early profile: no goals, setup, aims, stacks or tax return yet, and a field that no longer exists.
      await seed(page, { province: "BC", income: 52000, rrsp: 1000, spend: { groceries: 400 }, currentCard: "none", travel: "sometimes", retiredField: true });
      for (const path of ["/dashboard", "/budget", "/check", "/tools/savings-room"]) await opensWhole(page, path, errors);
      expect((await saved(page)).income).toBe(52000);
    });

    test("area 6, broken dependencies (cases 5 and 9): with accounts off, every signed-in part says so and the rest works", async ({ page }) => {
      test.setTimeout(60_000);
      const errors = watchErrors(page);
      // CI runs with no database: the same as Supabase being down for a signed-out visitor.
      for (const path of ["/budget/shared", "/budget/shared/join", "/sign-in", "/feedback"]) await opensWhole(page, path, errors);
      await page.goto("/check");
      // The money check works out entirely in the browser, so it still answers.
      await page.locator("#main").getByLabel(t.check.income).fill("82000");
      await page.locator("#main").getByLabel(t.check.rrsp).fill("5000");
      await expect(page.locator("#main").getByRole("heading", { name: t.check.rrspTitle })).toBeVisible();
      expect(errors).toEqual([]);
    });

    test("area 6, broken dependencies (case 3): a network that answers with a web page keeps the page working", async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto("/budget");
      // Every server call from here on gets a hotel sign-in page instead of an answer.
      await page.route("**/*", (route) =>
        route.request().resourceType() === "fetch" ? route.fulfill({ status: 200, contentType: "text/html", body: "<html><body>Sign in to the hotel Wi-Fi</body></html>" }) : route.continue(),
      );
      const main = page.locator("#main");
      await main.getByRole("button", { name: t.budget.addCost }).click();
      await main.getByLabel(t.budget.name, { exact: true }).first().fill("Phone");
      await expect.poll(async () => (await saved(page)).budget?.bills?.[0]?.name).toBe("Phone");
      expect(errors).toEqual([]);
    });
  });
}

// Live site only: each needs a real account, a second person or control over the database.
// The tester runs these by hand on the live preview before launch (docs/RESILIENCE.md, release test).
const LIVE_ONLY = [
  "area 3 (case 2): a very slow connection shows the page shell and figures the browser can work out at once",
  "area 3 (case 4): the database taking 30 seconds or waking up shows Try again after about 10 seconds, never an endless spinner",
  "area 4 (case 6): Save on the shared budget tapped twice saves once; joining with the same invite twice adds one member",
  "area 5 (case 7): sign-in expired mid-edit keeps the change, asks to sign in again, then saves it",
  "area 5 (case 12): removed from a shared budget, or made look-only, while its page is open: the next save is refused and says so",
  "area 5 (case 14): a profile change made while signed in, page closed before it saved, is sent up on the next visit",
  "area 6 (case 4): Supabase paused: signed-in pages say so and keep what was typed",
  "area 6 (case 11): payments: not applicable while Anna is free",
];
for (const item of LIVE_ONLY) {
  test(`release test, live site only: ${item}`, () => {
    test.skip(true, "Needs the live site with real accounts; run by hand before launch and record in docs/STATUS.md item 27");
  });
}
