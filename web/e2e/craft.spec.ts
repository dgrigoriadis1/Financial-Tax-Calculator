import { expect } from "@playwright/test";
import { test } from "./helpers";
import { DICT, PAGES, expectNoAxeProblems, plain, useLocale, type Locale } from "./helpers";

// The 18 not-AI-made checks and the small transitions (docs/design/system.md, docs/design/transitions.md,
// backlog items 25 and 28), in a real browser. Unit tests hold the rest (tests/craft-checks.test.ts,
// tests/transitions.test.ts).

const t = DICT.en;

test.beforeEach(async ({ context, baseURL }) => {
  await useLocale(context, "en", baseURL!);
});

test("check 16: no page shows a date as 2026-12-21", async ({ page }) => {
  test.setTimeout(120_000);
  for (const path of PAGES) {
    await page.goto(path);
    const text = await page.locator("#main").innerText();
    expect(text, path).not.toMatch(/\b20\d\d-[01]\d-[0-3]\d\b/);
  }
});

for (const locale of ["en", "fr"] as Locale[]) {
  test(`check 15: one Settings page groups every setting (${locale})`, async ({ page, context, baseURL }) => {
    await useLocale(context, locale, baseURL!);
    const s = DICT[locale].settings;
    await page.goto("/settings");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(s.title);
    const main = page.locator("#main");
    for (const [title, link, href] of [
      [s.accountTitle, s.accountSignIn, "/sign-in"],
      [s.notificationsTitle, s.remindersLink, "/budget#reminders"],
      [s.displayTitle, s.displayLink, "/profile#display"],
      [s.dataTitle, s.profileLink, "/profile"],
      [s.dataTitle, s.connectionsLink, "/connections"],
      [s.dataTitle, s.dataLink, "/data"],
    ]) {
      const group = main.getByRole("region", { name: title });
      await expect(group).toBeVisible();
      await expect(group.getByRole("link", { name: link })).toHaveAttribute("href", href);
    }
    await expect(page.locator("header").getByRole("link", { name: DICT[locale].nav.settings })).toHaveAttribute("href", "/settings");
    await main.getByRole("link", { name: s.displayLink }).click();
    await expect(page.locator("#display")).toBeVisible();
  });
}

test("check 13: the status bar takes the look's top bar colour, and follows a change of look", async ({ page }) => {
  const bar = () =>
    page.evaluate(() => ({
      tags: document.querySelectorAll('meta[name="theme-color"]').length,
      content: document.querySelector('meta[name="theme-color"]')?.getAttribute("content") ?? "",
      header: getComputedStyle(document.documentElement).getPropertyValue("--header-bg").trim(),
    }));
  await page.addInitScript(() => window.localStorage.setItem("anna-look", "night"));
  await page.goto("/profile");
  await expect(page.locator("html")).toHaveAttribute("data-look", "night");
  let now = await bar();
  expect(now.tags).toBe(1);
  expect(now.content).toBe(now.header);
  await page.evaluate(() => {
    window.localStorage.setItem("anna-look", "ember");
    (window as Window & { annaApplyLook?: () => void }).annaApplyLook?.();
  });
  now = await bar();
  expect(now.content).toBe(now.header);
  expect(now.content).not.toBe("");
});

test("check 2 and row 6: the header's icons swap with what they do", async ({ page }) => {
  await page.goto("/check");
  const hide = page.getByRole("button", { name: t.nav.hideAmounts });
  await expect(hide.locator(".icon-swap")).toHaveAttribute("data-active", "false");
  await hide.click();
  const show = page.getByRole("button", { name: t.nav.showAmounts });
  await expect(show).toHaveAttribute("aria-pressed", "true");
  await expect(show.locator(".icon-swap")).toHaveAttribute("data-active", "true");
  await show.click();
});

test("row 16: the phone menu grows from its button and its icon turns into a close mark", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/check");
  const toggle = page.getByRole("button", { name: t.nav.menu });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(toggle.locator(".icon-swap")).toHaveAttribute("data-active", "true");
  // A transition, not a one-way animation, so closing it mid-opening reverses it (backlog 36).
  const moves = await page.locator("#site-nav-list").evaluate((el) => getComputedStyle(el).transitionProperty);
  expect(moves).toContain("opacity");
  expect(moves).toContain("transform");
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(wide).toBeLessThanOrEqual(320);
});

test("row 17: the toast slides up, and with Reduce motion it only fades", async ({ page }) => {
  await page.goto("/budget");
  await page.getByRole("button", { name: t.budget.addCost }).click();
  await page.getByRole("button", { name: `${t.budget.remove}: ${t.budget.newCostName}` }).click();
  const toast = page.locator(".toast");
  await expect(toast).toHaveAttribute("data-state", "open");
  expect(await toast.evaluate((el) => getComputedStyle(el).animationName)).toBe("toast-in");
  await toast.getByRole("button", { name: t.budget.undo }).click();
  await expect(page.getByRole("button", { name: `${t.budget.remove}: ${t.budget.newCostName}` })).toBeVisible();
  await expect(toast).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: `${t.budget.remove}: ${t.budget.newCostName}` }).click();
  expect(await page.locator(".toast").evaluate((el) => getComputedStyle(el).animationName)).toBe("fade-in");
});

test("row 10: a file that can't be read marks its field and says why", async ({ page }) => {
  const s = t.statement;
  await page.goto("/budget/statement");
  const field = page.locator("#main").getByLabel(s.fileLabel);
  await field.setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: Buffer.from("not a statement") });
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAttribute("aria-describedby", "statement-error");
  await expect(page.locator("#statement-error")).toHaveText(plain(s.notCsv));
  expect(await field.evaluate((el) => getComputedStyle(el).animationName)).toBe("field-shake");
  await expectNoAxeProblems(page);
});

test("rows 5, 18 and 20: the add menu opens from its plus, a stack pins to the front, a tick draws itself", async ({ page }) => {
  const st = t.stacks;
  // The stacks show once the profile has something in it.
  await page.goto("/tools/benefits");
  await page.getByLabel(t.benefits.income).fill("60000");
  await page.goto("/dashboard");
  const menu = page.locator("details.add-menu");
  await menu.locator("summary").click();
  await expect(menu).toHaveAttribute("open", "");
  const plus = menu.locator(".add-plus");
  await expect.poll(() => plus.evaluate((el) => getComputedStyle(el).transform)).not.toBe("none");
  const box = page.getByRole("checkbox", { name: st.names.loan });
  await box.check();
  await expect(box).toBeChecked();
  await expect.poll(() => box.evaluate((el) => getComputedStyle(el, "::before").clipPath)).toMatch(/inset\(0(px)?\)|inset\(0px 0px 0px 0px\)/);

  const stacks = page.getByRole("region", { name: st.label });
  const pin = stacks.getByRole("button", { name: `${st.pin}: ${plain(st.names.budget)}` });
  await expect(pin).toHaveAttribute("aria-pressed", "false");
  await pin.click();
  await expect(pin).toHaveAttribute("aria-pressed", "true");
  await expect(stacks.locator(".stack").first()).toHaveAttribute("data-stack", "budget");
  await page.reload();
  await expect(page.getByRole("region", { name: st.label }).locator(".stack").first()).toHaveAttribute("data-stack", "budget");
  await expectNoAxeProblems(page);
});

test("one font (Dec 22): titles, text, buttons, what people type, figures and the logo's letters are all Manrope", async ({ page }) => {
  await page.goto("/tools/benefits");
  const main = page.locator("#main");
  const income = page.getByLabel(t.benefits.income);
  await income.fill("60000");
  const family = (sel: ReturnType<typeof page.locator>) => sel.evaluate((el) => getComputedStyle(el).fontFamily);
  const body = await page.locator("body").evaluate((el) => getComputedStyle(el).fontFamily);
  expect(body).toMatch(/Manrope/i);
  expect(await family(main.locator("h1").first())).toBe(body);
  expect(await family(main.locator("p").first())).toBe(body);
  expect(await family(income)).toBe(body);
  // The name logo's "nna" is text inside the logo's SVG, in the same font.
  expect(await family(page.locator(".site-header .brand-rest"))).toBe(body);
  // Figures: same font, digits lined up.
  const figure = main.locator(".num, .figure-num, .stat-value, td.num").first();
  if (await figure.count()) {
    expect(await family(figure)).toBe(body);
    expect(await figure.evaluate((el) => getComputedStyle(el).fontVariantNumeric)).toContain("tabular-nums");
  }
});
