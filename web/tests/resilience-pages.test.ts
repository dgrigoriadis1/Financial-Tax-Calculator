// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, click, render } from "./helpers/render";
import { en, fr } from "../lib/i18n/dictionaries";
import { SHARED_DRAFT_KEY } from "../lib/household/draft";
import { EMPTY_SHARED, type SharedData } from "../lib/household/schema";

// docs/RESILIENCE.md cases 7, 12, 13 and 14 on the pages themselves (backlog item 27). The shared
// budget needs a signed-in account, which the browser tests in CI don't have, so it is rendered
// here with its server calls stubbed; the release test (e2e/release.spec.ts) covers it on a live site.

const saveShared = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ refresh: () => {} }) }));
vi.mock("../app/budget/shared/actions", () => ({
  saveShared: (...args: unknown[]) => saveShared(...args),
  createHousehold: async () => ({ ok: true }),
  leaveHousehold: async () => ({ ok: true }),
  makeInvite: async () => ({ ok: false, reason: "error" }),
  setMemberCanEdit: async () => ({ ok: true }),
  setNickname: async () => ({ ok: true }),
  getMyShared: async () => null,
}));
const sync = { state: "idle" as string, freshness: { kind: "device" } as { kind: string; changed?: boolean }, checkedAt: null as string | null, retries: 0 };
vi.mock("../lib/profile/ProfileProvider", () => ({
  useProfile: () => ({ syncState: sync.state, retrySync: () => (sync.retries += 1), freshness: sync.freshness, checkedAt: sync.checkedAt, signedIn: true }),
}));

const { SharedBudget } = await import("../app/budget/shared/SharedBudget");
const { MoneyInput } = await import("../components/MoneyInput");
const { SyncNotice } = await import("../components/SyncNotice");

const ID = "11111111-2222-4333-8444-555555555555";
const ME = "aaaaaaaa-2222-4333-8444-555555555555";
const rent: SharedData = { ...EMPTY_SHARED, bills: [{ id: "b1", name: "Rent", amount: 1800, every: "month", day: 1, month: 1 }] };
const household = (canEdit = true) => ({
  id: ID,
  data: rent,
  members: [{ userId: ME, nickname: "Sam", isMe: true, canEdit, worth: null }],
  updatedAt: "2026-12-22T10:00:00Z",
});

/** Types into a controlled React input the way a person does. */
function type(input: HTMLInputElement, value: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  act(() => {
    set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const button = (root: HTMLElement, name: string) => [...root.querySelectorAll("button, a")].find((b) => b.textContent === name) ?? null;

beforeEach(() => {
  window.localStorage.clear();
  saveShared.mockReset();
  sync.state = "idle";
});
afterEach(() => {
  document.body.innerHTML = "";
});

describe("case 12: the shared budget when access changes mid-page", () => {
  for (const [locale, t] of [["en", en], ["fr", fr]] as const) {
    it(`removed from the shared budget: says so, nothing is saved, and Load the latest is offered (${locale})`, async () => {
      saveShared.mockResolvedValue({ ok: false, reason: "removed" });
      const r = render(SharedBudget, { t, locale, household: household() });
      const name = r.container.querySelector<HTMLInputElement>('input[maxlength="60"]')!;
      type(name, "Rent and hydro");
      click(button(r.container, t.shared.save));
      await flush();
      expect(r.container.querySelector('[role="alert"]')?.textContent).toContain(t.shared.removed);
      expect(button(r.container, t.shared.loadLatest)).not.toBeNull();
      // The typed change is still on screen.
      expect(name.value).toBe("Rent and hydro");
      // A shared budget they're no longer in keeps no draft.
      expect(window.localStorage.getItem(SHARED_DRAFT_KEY)).toBeNull();
    });
  }

  it("made look-only: says so and offers the latest version", async () => {
    saveShared.mockResolvedValue({ ok: false, reason: "lookOnly" });
    const r = render(SharedBudget, { t: en, locale: "en" as const, household: household() });
    type(r.container.querySelector<HTMLInputElement>('input[maxlength="60"]')!, "Hydro");
    click(button(r.container, en.shared.save));
    await flush();
    expect(r.container.querySelector('[role="alert"]')?.textContent).toContain(en.shared.lookOnlyNow);
  });

  it("sign-in ended: keeps the changes on this device and asks to sign in again", async () => {
    saveShared.mockResolvedValue({ ok: false, reason: "signedOut" });
    const r = render(SharedBudget, { t: en, locale: "en" as const, household: household() });
    type(r.container.querySelector<HTMLInputElement>('input[maxlength="60"]')!, "Hydro");
    click(button(r.container, en.shared.save));
    await flush();
    expect(r.container.querySelector('[role="alert"]')?.textContent).toContain(en.shared.signedOut);
    expect(button(r.container, en.shared.signInAgain)?.getAttribute("href")).toBe("/sign-in");
    const kept = JSON.parse(window.localStorage.getItem(SHARED_DRAFT_KEY)!);
    expect(kept.data.bills[0].name).toBe("Hydro");
  });

  it("a save that works drops the draft", async () => {
    saveShared.mockResolvedValue({ ok: true, updatedAt: "2026-12-22T11:00:00Z" });
    const r = render(SharedBudget, { t: en, locale: "en" as const, household: household() });
    type(r.container.querySelector<HTMLInputElement>('input[maxlength="60"]')!, "Hydro");
    expect(window.localStorage.getItem(SHARED_DRAFT_KEY)).not.toBeNull();
    click(button(r.container, en.shared.save));
    await flush();
    expect(window.localStorage.getItem(SHARED_DRAFT_KEY)).toBeNull();
  });
});

describe("case 14: the shared budget closed before Save", () => {
  it("offers the unsaved changes back on return, and brings them back", async () => {
    window.localStorage.setItem(SHARED_DRAFT_KEY, JSON.stringify({ householdId: ID, seen: "2026-12-22T10:00:00Z", data: { ...rent, bills: [{ ...rent.bills[0], name: "Rent and hydro" }] } }));
    const r = render(SharedBudget, { t: fr, locale: "fr" as const, household: household() });
    await flush();
    expect(r.container.textContent).toContain(fr.shared.draftBack);
    click(button(r.container, fr.shared.draftRestore));
    expect(r.container.querySelector<HTMLInputElement>('input[maxlength="60"]')!.value).toBe("Rent and hydro");
    expect(r.container.textContent).not.toContain(fr.shared.draftBack);
  });

  it("discarding drops them; a look-only member is never offered a draft", async () => {
    const draft = JSON.stringify({ householdId: ID, seen: "x", data: EMPTY_SHARED });
    window.localStorage.setItem(SHARED_DRAFT_KEY, draft);
    const r = render(SharedBudget, { t: en, locale: "en" as const, household: household() });
    await flush();
    click(button(r.container, en.shared.draftDiscard));
    expect(window.localStorage.getItem(SHARED_DRAFT_KEY)).toBeNull();
    r.unmount();
    window.localStorage.setItem(SHARED_DRAFT_KEY, draft);
    const look = render(SharedBudget, { t: en, locale: "en" as const, household: household(false) });
    await flush();
    expect(look.container.textContent).not.toContain(en.shared.draftBack);
  });
});

describe("case 13: the money field with a huge or odd amount", () => {
  it("holds 50 pasted digits at the largest amount and says so, in English and French", () => {
    for (const [locale, t] of [["en", en], ["fr", fr]] as const) {
      const got: number[] = [];
      const r = render(MoneyInput, { id: `m-${locale}`, value: 0, onChange: (n: number) => got.push(n), locale, cappedNote: t.limits.amountCapped });
      const input = r.container.querySelector("input")!;
      type(input, "9".repeat(50));
      expect(got.at(-1)).toBe(100_000_000);
      const note = r.container.querySelector('[role="status"]')!;
      expect(note.textContent).toBe(t.limits.amountCapped);
      expect(input.getAttribute("aria-describedby")).toContain(note.id);
      type(input, `12${"\u{1F600}"}34`);
      expect(got.at(-1)).toBe(1234);
      expect(note.textContent).toBe("");
      r.unmount();
    }
  });
});

describe("case 7: the profile save when the sign-in ended", () => {
  it("says so and links to sign in again, in English and French", () => {
    sync.state = "signedOut";
    for (const t of [en, fr]) {
      const r = render(SyncNotice, { t, locale: t === en ? ("en" as const) : ("fr" as const) });
      expect(r.container.textContent).toContain(t.sync.signedOut);
      expect(button(r.container, t.sync.signInAgain)?.getAttribute("href")).toBe("/sign-in");
      r.unmount();
    }
  });
});

describe("speed tips 2 and 3: a tap put back, and last time's figures (backlog 35)", () => {
  it("a failed tap says it's back as it was, with Retry, in English and French", () => {
    sync.state = "rolledBack";
    sync.retries = 0;
    for (const [locale, t] of [["en", en], ["fr", fr]] as const) {
      const r = render(SyncNotice, { t, locale });
      expect(r.container.textContent).toContain(t.sync.rolledBack);
      click(button(r.container, t.sync.retry));
      r.unmount();
    }
    expect(sync.retries).toBe(2);
  });

  it("a failed refresh says when the figures were last updated, as a human date", () => {
    sync.state = "idle";
    sync.freshness = { kind: "stale" };
    sync.checkedAt = new Date().toISOString();
    for (const [locale, t] of [["en", en], ["fr", fr]] as const) {
      const r = render(SyncNotice, { t, locale });
      const today = locale === "en" ? "today" : "aujourd'hui";
      expect(r.container.querySelector(".fresh-note")?.textContent).toBe(t.sync.lastUpdated.replace("{date}", today));
      r.unmount();
    }
    sync.freshness = { kind: "fresh", changed: true };
    const r = render(SyncNotice, { t: en, locale: "en" as const });
    expect(r.container.querySelector(".fresh-note")?.textContent).toBe(en.sync.updatedNow);
    r.unmount();
    sync.freshness = { kind: "device" };
    sync.checkedAt = null;
  });
});
