import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./helpers";
import { DICT, expectNoAxeProblems, watchErrors } from "./helpers";

// 20 small UI details (docs/design/ui-details.md, backlog 36), from Dimitri's Dec 22, 2026 reel "20 UI tips to send
// to Claude for better design": the shortcut hint (row 4), 44 px tap areas (row 13), Back closes an open sheet
// (row 12), swipe down to close (row 10) and stacks growing into their pages (row 9).

const t = DICT.en;

/** Pulls an element down with one finger, from its top edge, by `dy` px. */
async function swipeDown(page: Page, el: Locator, dy: number) {
  const box = (await el.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + 8;
  await el.evaluate(
    (node, { x, y, dy }) => {
      const at = (cy: number) => [new Touch({ identifier: 1, target: node, clientX: x, clientY: cy })];
      const fire = (type: string, touches: Touch[], changed: Touch[]) =>
        node.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches, targetTouches: touches, changedTouches: changed }));
      fire("touchstart", at(y), at(y));
      for (let step = 1; step <= 4; step++) fire("touchmove", at(y + (dy * step) / 4), at(y + (dy * step) / 4));
      fire("touchend", [], at(y + dy));
    },
    { x, y, dy },
  );
}

/** The tap area of an element: its own box or its invisible ::after, whichever is bigger. */
const tapArea = (el: Locator) =>
  el.evaluate((node) => {
    const own = node.getBoundingClientRect();
    const after = getComputedStyle(node, "::after");
    return { w: Math.max(own.width, parseFloat(after.width) || 0), h: Math.max(own.height, parseFloat(after.height) || 0) };
  });

/** Sets up a profile with an income, so Home shows its stacks. */
async function withStacks(page: Page) {
  await page.goto("/tools/benefits");
  await page.getByLabel(t.benefits.income).fill("60000");
  await page.goto("/dashboard");
}

test.describe("on a computer", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("row 4: the search button shows Ctrl K (this browser isn't an Apple one) and the shortcut opens it", async ({ page }) => {
    await page.goto("/check");
    const search = page.getByRole("button", { name: new RegExp(`^${t.nav.search}`) });
    const key = search.locator("kbd.key-hint");
    await expect(key).toBeVisible();
    await expect(key).toHaveText(t.nav.shortcutOther);
    await expect(search).toHaveAttribute("aria-keyshortcuts", "Control+K");
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("dialog", { name: t.nav.search })).toBeVisible();
  });

  test("row 13: the small buttons in the top bar answer a tap up to 22 px from their middle", async ({ page }) => {
    await page.goto("/check");
    for (const button of [
      page.getByRole("button", { name: new RegExp(`^${t.nav.search}`) }),
      page.getByRole("button", { name: t.nav.hideAmounts }),
    ]) {
      const box = (await button.boundingBox())!;
      const area = await button.evaluate((el) => {
        const after = getComputedStyle(el, "::after");
        return { w: parseFloat(after.width), h: parseFloat(after.height) };
      });
      expect(area.w).toBeGreaterThanOrEqual(44);
      expect(area.h).toBeGreaterThanOrEqual(44);
      // Just above and below the words, outside the button's own box, a tap still lands on the button.
      for (const dy of [-20, 20]) {
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2 + dy;
        const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest("button")?.textContent ?? null, { x, y });
        expect(hit, `${dy}`).toBe(await button.textContent());
      }
    }
  });

  test("row 13: Home's add-a-stack button, drag handles and pins have 44 by 44 tap areas", async ({ page }) => {
    await withStacks(page);
    const menu = page.locator("details.add-menu");
    await menu.locator("summary").click();
    for (const el of [menu.locator("summary"), menu.locator(".drag-handle").first()]) {
      const area = await tapArea(el);
      expect(area.w).toBeGreaterThanOrEqual(44);
      expect(area.h).toBeGreaterThanOrEqual(44);
    }
    // The pin is a 44 px button already.
    const pin = page.locator(".pin-button").first();
    const box = (await pin.boundingBox())!;
    expect(Math.round(box.width)).toBeGreaterThanOrEqual(44);
    expect(Math.round(box.height)).toBeGreaterThanOrEqual(44);
  });

  test("row 12: Back closes the search before it leaves the page; closing it any other way leaves Back as it was", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/budget");
    await page.goto("/check");
    const search = page.getByRole("button", { name: new RegExp(`^${t.nav.search}`) });
    const dialog = page.getByRole("dialog", { name: t.nav.search });
    await search.click();
    await expect(dialog).toBeVisible();
    await page.goBack();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/check$/);
    // Escape closes it too, and takes its history entry with it: one Back goes to the page before.
    await search.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page.goBack();
    await expect(page).toHaveURL(/\/budget$/);
    expect(errors).toEqual([]);
  });

  test("row 12: a page picked in the search replaces the search's entry, so Back comes straight back", async ({ page }) => {
    await page.goto("/check");
    await page.getByRole("button", { name: new RegExp(`^${t.nav.search}`) }).click();
    const dialog = page.getByRole("dialog", { name: t.nav.search });
    await dialog.getByRole("link", { name: t.nav.budget, exact: true }).click();
    await expect(page).toHaveURL(/\/budget$/);
    await expect(dialog).toBeHidden();
    await page.goBack();
    await expect(page).toHaveURL(/\/check$/);
    await expect(dialog).toBeHidden();
  });

  test("row 9: a stack's link grows into its page, and with Reduce motion the page just changes", async ({ page }) => {
    const errors = watchErrors(page);
    await withStacks(page);
    const stacks = page.getByRole("region", { name: t.stacks.label });
    const link = stacks.locator('.stack a[href^="/"]').first();
    const href = (await link.getAttribute("href"))!;
    await link.click();
    const path = href.split(/[?#]/)[0];
    await expect.poll(() => new URL(page.url()).pathname).toBe(path);
    await expect(page.locator("h1").first()).toBeVisible();
    // Once it's done, nothing is left marked for the transition.
    await expect.poll(() => page.evaluate(() => document.documentElement.getAttribute("data-vt"))).toBeNull();

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/dashboard");
    const started = await page.evaluate(() => {
      (window as unknown as { vtCalls: number }).vtCalls = 0;
      const real = document.startViewTransition?.bind(document);
      if (real) {
        document.startViewTransition = ((cb: () => void) => {
          (window as unknown as { vtCalls: number }).vtCalls++;
          return real(cb);
        }) as typeof document.startViewTransition;
      }
      return Boolean(real);
    });
    await page.getByRole("region", { name: t.stacks.label }).locator('.stack a[href^="/"]').first().click();
    await expect(page).not.toHaveURL(/\/dashboard$/);
    if (started) expect(await page.evaluate(() => (window as unknown as { vtCalls: number }).vtCalls)).toBe(0);
    expect(errors).toEqual([]);
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("row 4: no key label on a touch-only phone", async ({ page }) => {
    await page.goto("/check");
    await page.getByRole("button", { name: t.nav.menu }).click();
    const search = page.getByRole("button", { name: new RegExp(`^${t.nav.search}`) });
    await expect(search).toBeVisible();
    await expect(search.locator("kbd.key-hint")).toBeHidden();
  });

  test("row 13: the stacks' arrows have 44 by 44 tap areas", async ({ page }) => {
    await withStacks(page);
    for (const name of [t.stacks.prev, t.stacks.next]) {
      const area = await tapArea(page.getByRole("button", { name }));
      expect(area.w, name).toBeGreaterThanOrEqual(44);
      expect(area.h, name).toBeGreaterThanOrEqual(44);
    }
  });

  test("row 12: the back gesture closes the Tools list first, then leaves the page", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/budget");
    await page.goto("/check");
    const pill = page.getByRole("navigation", { name: t.tabs.label });
    const tools = pill.getByRole("button", { name: t.tabs.tools, exact: true });
    const sheet = page.locator("#tab-pill-tools");
    await tools.click();
    await expect(sheet).toBeVisible();
    await page.goBack();
    await expect(sheet).toBeHidden();
    await expect(tools).toHaveAttribute("aria-expanded", "false");
    await expect(page).toHaveURL(/\/check$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/budget$/);
    expect(errors).toEqual([]);
  });

  test("row 12: the back gesture closes the phone menu, and a tool picked from the list leaves no extra Back", async ({ page }) => {
    await page.goto("/check");
    const toggle = page.getByRole("button", { name: t.nav.menu });
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await page.goBack();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page).toHaveURL(/\/check$/);

    const pill = page.getByRole("navigation", { name: t.tabs.label });
    await pill.getByRole("button", { name: t.tabs.tools, exact: true }).click();
    await pill.getByRole("link", { name: t.nav.rateChange, exact: true }).click();
    await expect(page).toHaveURL(/\/tools\/rate-change$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/check$/);
    await expect(page.locator("#tab-pill-tools")).toBeHidden();
  });

  test("row 12: the back gesture closes Home's add-a-stack menu", async ({ page }) => {
    await withStacks(page);
    const menu = page.locator("details.add-menu");
    await menu.locator("summary").click();
    await expect(menu).toHaveAttribute("open", "");
    await page.goBack();
    await expect(menu).not.toHaveAttribute("open", "");
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("row 10: a downward swipe closes the Tools list; a short one lets it settle back", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/check");
    const pill = page.getByRole("navigation", { name: t.tabs.label });
    const tools = pill.getByRole("button", { name: t.tabs.tools, exact: true });
    const sheet = page.locator("#tab-pill-tools");
    await tools.click();
    await expect(sheet).toBeVisible();
    await swipeDown(page, sheet, 20);
    await page.waitForTimeout(300);
    await expect(sheet).toBeVisible();
    await expect(tools).toHaveAttribute("aria-expanded", "true");
    await swipeDown(page, sheet, 120);
    await expect(sheet).toBeHidden();
    await expect(tools).toHaveAttribute("aria-expanded", "false");
    expect(errors).toEqual([]);
  });

  test("row 10: a downward swipe closes the page search", async ({ page }) => {
    await page.goto("/check");
    await page.getByRole("button", { name: t.nav.menu }).click();
    await page.getByRole("button", { name: new RegExp(`^${t.nav.search}`) }).click();
    const dialog = page.getByRole("dialog", { name: t.nav.search });
    await expect(dialog).toBeVisible();
    await swipeDown(page, dialog, 120);
    await expect(dialog).toBeHidden();
  });

  test("row 11: the Tools list closes the way it opened, from wherever it is", async ({ page }) => {
    await page.goto("/check");
    const pill = page.getByRole("navigation", { name: t.tabs.label });
    const tools = pill.getByRole("button", { name: t.tabs.tools, exact: true });
    const sheet = page.locator("#tab-pill-tools");
    expect(await sheet.evaluate((el) => getComputedStyle(el).transitionProperty)).toContain("opacity");
    // A second tap mid-opening: it turns round and ends closed, with nothing left half-drawn.
    await tools.click();
    await tools.click();
    await expect(tools).toHaveAttribute("aria-expanded", "false");
    await expect(sheet).toBeHidden();
  });
});

// Ten UI functions (docs/design/ui-details.md, backlog 38), from Dimitri's Dec 22, 2026 reel: rows 5 to 8.
test.describe("ten UI functions", () => {
  test("row 5: the plus stretches into a counter and folds back to the plus at zero", async ({ page }) => {
    await page.goto("/tools/benefits");
    const group = page.getByRole("group", { name: t.benefits.childrenUnder6 });
    const add = group.getByRole("button", { name: t.ui.addOne.replace("{label}", t.benefits.childrenUnder6) });
    const take = group.getByRole("button", { name: t.ui.takeOne.replace("{label}", t.benefits.childrenUnder6) });
    await expect(take).toHaveCount(0);
    await add.click();
    await add.click();
    await expect(group.locator("output")).toHaveText("2");
    await take.click();
    await take.click();
    await expect(take).toHaveCount(0);
    await expect(add).toBeFocused();
    await expectNoAxeProblems(page);
  });

  test("row 8: on a computer, Share opens in place into Copy and Email, and closes back to Share", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/faq");
    await page.evaluate(
      (value) => window.localStorage.setItem("anna_profile_v1", value),
      JSON.stringify({
        province: "ON",
        income: 70000,
        budget: { payFrequency: "biweekly", nextPayday: "", otherDeductions: 0, bills: [{ id: "rent", name: "Rent", amount: 1700, every: "month", day: 1, month: 1 }], planned: [], changes: [], splitTo: "chequing", checkIns: [], selfEmployedNet: 0 },
      }),
    );
    await page.goto("/budget");
    const share = page.locator("#main").getByRole("button", { name: t.ui.share, exact: true });
    await share.click();
    const options = page.getByRole("group", { name: t.ui.share });
    await expect(options.getByRole("button", { name: t.ui.copy, exact: true })).toBeFocused();
    await expect(options.getByRole("link", { name: t.ui.email })).toHaveAttribute("href", /^mailto:\?subject=Your%20paycheque%20split&body=/);
    await expectNoAxeProblems(page);
    await options.getByRole("button", { name: t.ui.closeShare }).click();
    await expect(share).toBeFocused();
    // A click anywhere else folds it back too (design hand-off step 16).
    await share.click();
    await expect(options).toBeVisible();
    await page.locator("#main h1").first().click();
    await expect(options).toBeHidden();
    await expect(share).toBeVisible();
  });
});

test.describe("ten UI functions on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("row 7: the page scales back and dims under the Tools list, and comes back when it closes", async ({ page }) => {
    await page.goto("/check");
    const tools = page.getByRole("navigation", { name: t.tabs.label }).getByRole("button", { name: t.tabs.tools, exact: true });
    const root = page.locator("html");
    await tools.click();
    await expect(root).toHaveAttribute("data-sheet-open", "");
    await expect.poll(() => page.locator("#main").evaluate((el) => getComputedStyle(el).scale)).toBe("0.96");
    await page.keyboard.press("Escape");
    await expect(root).not.toHaveAttribute("data-sheet-open", "");
  });

  test("row 7: with Reduce motion the page only dims", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/check");
    await page.getByRole("navigation", { name: t.tabs.label }).getByRole("button", { name: t.tabs.tools, exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-sheet-open", "");
    expect(await page.locator("#main").evaluate((el) => getComputedStyle(el).scale)).toBe("none");
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.body, "::after").opacity)).toBe("1");
  });
});

// Design step 22 (Dec 25): the Compact view setting is a switch. (The sign-in email's floating label, step 16, only
// shows where Supabase is set up, so tests/motion-step22.test.ts checks it instead.)
test("Compact view is a switch", async ({ page }) => {
  await page.goto("/profile");
  const compact = page.getByRole("switch", { name: t.looks.compact, exact: true });
  await expect(compact).not.toBeChecked();
  await compact.check();
  await expect(page.locator("html")).toHaveAttribute("data-density", "compact");
  await compact.uncheck();
  await expect(page.locator("html")).not.toHaveAttribute("data-density", "compact");
});
