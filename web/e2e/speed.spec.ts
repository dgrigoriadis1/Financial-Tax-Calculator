import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { DICT, plain, test } from "./helpers";

// Backlog 35 (docs/design/speed.md tips 2 and 3): a stack tap shows at once, and when the save to
// the account fails it is put back with a message and Retry; a signed-in page opens on last time's
// figures and, when the account can't be read, says when they were last updated.
//
// CI has no account, so the page is made to believe it is signed in: the layout's flight data for
// the profile holder is rewritten to `signedIn: true` (nothing else on the page changes), and every
// server action (reading and saving the account's profile) is answered with an error by a route
// intercept. That is the failed account save this spec checks.

// Anna's service worker answers page loads itself (public/sw.js), and requests a service worker
// makes never reach page.route, so the rewrite above would miss the page. Block it for this spec.
test.use({ serviceWorkers: "block" });

const t = DICT.en;
const CHECKED_KEY = "anna_profile_checked";

async function signedInWithFailingAccount(page: Page) {
  await page.route("**/*", async (route) => {
    const req = route.request();
    if (req.method() === "POST" && req.headers()["next-action"]) {
      // The service answers with an error; Next rejects the call on a plain-text error answer.
      await route.fulfill({ status: 500, contentType: "text/plain", body: "account unavailable" });
      return;
    }
    if (req.resourceType() !== "document") return route.fallback();
    const res = await route.fetch();
    const body = (await res.text()).split('\\"signedIn\\":false,\\"userId\\":\\"\\"').join('\\"signedIn\\":true,\\"userId\\":\\"e2e\\"');
    await route.fulfill({ response: res, body });
  });
}

test("a stack tap shows at once and is put back with Retry when the account save fails; last time's figures say when they were updated", async ({ page }) => {
  const st = t.stacks;
  // Last time's profile on this device, last updated from the account yesterday.
  await page.goto("/tools/benefits");
  await page.getByLabel(t.benefits.income).fill("60000");
  const yesterday = new Date(Date.now() - 86_400_000).toISOString();
  await page.evaluate(([key, at]) => window.localStorage.setItem(key, JSON.stringify({ u: "e2e", at })), [CHECKED_KEY, yesterday] as const);

  await signedInWithFailingAccount(page);
  await page.goto("/dashboard");
  const stacks = page.getByRole("region", { name: st.label });
  const first = stacks.locator(".stack").first();
  await expect(first).toBeVisible();
  // The account couldn't be read: last time's figures stay, marked with when they were updated.
  await expect(page.locator(".fresh-note")).toHaveText(t.sync.lastUpdated.replace("{date}", "yesterday"));

  const firstId = await first.getAttribute("data-stack");
  const pinId = await stacks.locator(".stack").nth(1).getAttribute("data-stack");
  const pin = stacks.getByRole("button", { name: `${st.pin}: ${plain(st.names[pinId as keyof typeof st.names])}` });
  await pin.click();
  // Optimistic: the pinned stack is first before any answer from the account.
  await expect(first).toHaveAttribute("data-stack", pinId!);
  await expect(pin).toHaveAttribute("aria-pressed", "true");

  // The save fails: the tap is put back, with a calm message and Retry.
  const notice = page.locator(".sync-notice[data-state='rolledBack']");
  await expect(notice).toContainText(t.sync.rolledBack);
  await expect(stacks.locator(".stack").first()).toHaveAttribute("data-stack", firstId!);
  await expect(pin).toHaveAttribute("aria-pressed", "false");
  const saved = await page.evaluate(() => JSON.parse(window.localStorage.getItem("anna_profile_v1") ?? "{}"));
  expect(saved.stacks?.pinned ?? "").not.toBe(pinId);

  // Retry applies the tap again at once; the account still fails, so it's put back again.
  await notice.getByRole("button", { name: t.sync.retry }).click();
  await expect(stacks.locator(".stack").first()).toHaveAttribute("data-stack", firstId!);
  await expect(page.locator(".sync-notice[data-state='rolledBack']")).toBeVisible();
});
