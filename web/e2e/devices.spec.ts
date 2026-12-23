import { expect, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { formatMoney } from "../lib/ui/money";
import { DICT, expectNoAxeProblems, streamSettled, test, useLocale } from "./helpers";

// One Anna on every device (Dimitri, Dec 22, 2026): the same fonts, spacing proportions and colours on a phone, an
// iPad and a laptop, and one profile that follows the person from one screen to the next. Tester's cross-device check.

const DEVICES = {
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  ipad: { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true },
  laptop: { viewport: { width: 1440, height: 900 }, hasTouch: false, isMobile: false },
} as const;
type Device = keyof typeof DEVICES;
const NAMES = Object.keys(DEVICES) as Device[];

// Pages to compare, and which of them must show a text field and a figure (the others are checked when they have one).
// /settings is rows of links and buttons (app/settings/page.tsx), so it has no text field; its buttons carry the font check.
const PAGES: Array<{ path: string; input: boolean; figure: boolean }> = [
  { path: "/dashboard", input: false, figure: true },
  { path: "/budget", input: true, figure: true },
  { path: "/profile", input: false, figure: false },
  { path: "/settings", input: false, figure: false },
  { path: "/tools/tax-calculator", input: true, figure: true },
];

const COLOURS = ["--page", "--card", "--accent", "--ink", "--muted", "--num"];
const SPACING = ["--space-1", "--space-2", "--space-3", "--space-4", "--space-6", "--space-8", "--space-12", "--space-16"];

const t = DICT.en;
// With income alone Home's first four stacks have no figure (they need a budget, a planned RRSP or spending:
// app/dashboard/DashboardView.tsx), so the made-up person also plans an RRSP: the first stack, "found", then shows
// its tax refund as a figure on every device, worked out from tax rules alone (no card data).
const SEED = { income: 70000, province: "QC", rrsp: 5000 };
const FIGURE = ".figure-num, .stat-value, .card-sm .value, .num";
const INPUT = 'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), select, textarea';

async function open(browser: Browser, device: Device, baseURL: string): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext(DEVICES[device]);
  await useLocale(context, "en", baseURL);
  const page = await context.newPage();
  // A made-up person's salary, so the pages have figures to compare.
  await page.goto(`${baseURL}/faq`);
  await page.evaluate((seed) => window.localStorage.setItem("anna_profile_v1", JSON.stringify(seed)), SEED);
  return { context, page };
}

async function go(page: Page, url: string) {
  await page.goto(url);
  await streamSettled(page);
}

/** What the page draws with: each kind of text's font, the look's colours and the spacing steps, as the browser resolved them. */
function readLook(page: Page) {
  return page.evaluate(
    ({ colours, spacing, input, figure }) => {
      const main = document.querySelector("#main")!;
      const visible = (el: Element) => (el as HTMLElement).offsetParent !== null || getComputedStyle(el).position === "fixed";
      const first = (selector: string, root: ParentNode = main) => [...root.querySelectorAll(selector)].find(visible) ?? null;
      const font = (el: Element | null) => (el ? getComputedStyle(el).fontFamily : null);
      const root = getComputedStyle(document.documentElement);
      return {
        fonts: {
          h1: font(first("h1")),
          body: font(first("p")),
          button: font(first("button") ?? first("button", document)),
          input: font(first(input)),
          figure: font(first(figure)),
        },
        colours: Object.fromEntries(colours.map((n) => [n, root.getPropertyValue(n).trim()])),
        spacing: Object.fromEntries(spacing.map((n) => [n, root.getPropertyValue(n).trim()])),
        sideways: document.documentElement.scrollWidth - window.innerWidth,
      };
    },
    { colours: COLOURS, spacing: SPACING, input: INPUT, figure: FIGURE },
  );
}

for (const { path, input, figure } of PAGES) {
  test(`${path} uses the same font, colours and spacing on a phone, an iPad and a laptop`, async ({ browser, baseURL }) => {
    test.setTimeout(90_000);
    const seen: Partial<Record<Device, Awaited<ReturnType<typeof readLook>>>> = {};
    for (const device of NAMES) {
      const { context, page } = await open(browser, device, baseURL!);
      await go(page, `${baseURL}${path}`);
      await expect(page.locator("#main h1").first()).toBeVisible();
      // The profile is read in the browser after the page loads: wait for what this page must show before reading it.
      if (figure) await expect(page.locator("#main").locator(FIGURE).filter({ visible: true }).first(), `${device} ${path}: no figure found`).toBeVisible();
      if (input) await expect(page.locator("#main").locator(INPUT).filter({ visible: true }).first(), `${device} ${path}: no input found`).toBeVisible();
      const look = await readLook(page);
      seen[device] = look;

      // One font, Manrope, for headings, text, buttons, what people type and every figure.
      for (const [kind, family] of Object.entries(look.fonts)) {
        const required = kind === "input" ? input : kind === "figure" ? figure : true;
        if (family === null) {
          expect(required, `${device} ${path}: no ${kind} found`).toBe(false);
          continue;
        }
        expect(family, `${device} ${path} ${kind}`).toMatch(/Manrope/);
      }
      // Every spacing step is the design team's (4, 8, 12, 16, 24, 32, 48, 64 px).
      expect(Object.values(look.spacing)).toEqual(["4px", "8px", "12px", "16px", "24px", "32px", "48px", "64px"]);
      // No sideways scroll.
      expect(look.sideways, `${device} ${path} scrolls sideways`).toBeLessThanOrEqual(0);

      // Phones and an iPad get the floating pill; the laptop keeps the top menu.
      const pill = page.getByRole("navigation", { name: t.tabs.label });
      if (device === "laptop") {
        await expect(pill).toBeHidden();
        await expect(page.getByRole("navigation", { name: t.nav.menu }).getByRole("link", { name: t.nav.budget, exact: true })).toBeVisible();
      } else {
        await expect(pill).toBeVisible();
        await expect(pill.locator(".tab-pill-bar")).toBeVisible();
      }
      await expectNoAxeProblems(page);
      await context.close();
    }

    // The same values on all three: font stacks, the default look's colours and the spacing steps.
    const [first, ...rest] = NAMES;
    for (const device of rest) {
      expect(seen[device]!.fonts, `${device} fonts vs ${first}`).toEqual(seen[first]!.fonts);
      expect(seen[device]!.colours, `${device} colours vs ${first}`).toEqual(seen[first]!.colours);
      expect(seen[device]!.spacing, `${device} spacing vs ${first}`).toEqual(seen[first]!.spacing);
    }
    for (const [name, value] of Object.entries(seen[first]!.colours)) expect(value, `${name} is set`).not.toBe("");
  });
}

// One living profile: a figure typed on the phone is there at the laptop size and the iPad size, in the same browser.
test("a figure typed on the phone is there on the laptop and the iPad", async ({ page, context, baseURL }) => {
  test.setTimeout(60_000);
  await useLocale(context, "en", baseURL!);
  const salary = page.locator("#main").getByLabel(t.check.income);
  // The check's salary is a plain number field (app/check/MoneyCheck.tsx), the same element at every size, so it
  // shows the stored amount as typed ("72000") on the phone, the iPad and the laptop alike: compare the number,
  // and the text against the phone's own.
  const amountIn = async (p: Page) => Number((await p.locator("#main").getByLabel(t.check.income).inputValue()).replace(/[^\d.]/g, ""));
  let phoneText = "";
  const expectKept = async (p: Page) => {
    await expect.poll(() => amountIn(p)).toBe(72000);
    await expect(p.locator("#main").getByLabel(t.check.income)).toHaveValue(phoneText);
    await go(p, "/profile");
    const label = new RegExp(`^${t.profile.income.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);
    const row = p.locator("#main dt").filter({ hasText: label }).locator("xpath=following-sibling::dd[1]");
    await expect(row).toHaveText(formatMoney(72000, "en"));
  };

  await page.setViewportSize(DEVICES.phone.viewport);
  await page.goto("/check");
  await salary.fill("72000");
  await expect.poll(() => page.evaluate(() => JSON.parse(window.localStorage.getItem("anna_profile_v1") ?? "{}").income)).toBe(72000);
  phoneText = await salary.inputValue();

  for (const device of ["laptop", "ipad"] as const) {
    const other = await context.newPage();
    await other.setViewportSize(DEVICES[device].viewport);
    await go(other, "/check");
    await expectKept(other);
    expect(await other.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await other.close();
  }
});

// Design step 11 (Dec 23): on an iPad held sideways every tool page shows Home's stacks on the left, with its own
// stack selected; a tool that isn't on Home gets one selected row under "Open now", gone once you leave it.
test("an iPad held sideways lists Home's stacks beside each tool; phones don't", async ({ browser, baseURL }) => {
  const { context, page } = await open(browser, "ipad", baseURL!);
  await go(page, `${baseURL}/budget`);
  const rail = page.getByRole("navigation", { name: t.stacks.label });
  await expect(rail).toBeVisible();
  await expect(rail.getByRole("link", { name: t.stacks.names.budget })).toHaveAttribute("aria-current", "page");
  await expect(rail.getByText(t.stacks.openNow)).toHaveCount(0);
  const box = (await rail.boundingBox())!;
  expect(Math.round(box.width)).toBe(360);

  await go(page, `${baseURL}/tools/tax-notice`);
  await expect(rail.getByText(t.stacks.openNow)).toBeVisible();
  await expect(rail.getByRole("link", { name: t.nav.taxNotice })).toHaveAttribute("aria-current", "page");
  await rail.getByRole("link", { name: t.stacks.names.budget }).click();
  await expect(page).toHaveURL(/\/budget$/);
  await expect(rail.getByText(t.stacks.openNow)).toHaveCount(0);
  await expectNoAxeProblems(page);
  await context.close();

  const phone = await open(browser, "phone", baseURL!);
  await go(phone.page, `${baseURL}/budget`);
  await expect(phone.page.getByRole("navigation", { name: t.stacks.label })).toBeHidden();
  await phone.context.close();
});
