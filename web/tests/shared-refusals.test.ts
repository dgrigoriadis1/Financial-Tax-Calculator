// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, click, render } from "./helpers/render";
import { en, fr } from "../lib/i18n/dictionaries";
import { SHARED_DRAFT_KEY } from "../lib/household/draft";
import { EMPTY_SHARED } from "../lib/household/schema";
import { memberRefusal, refusalFrom, refusalMessage, type ActionRefusal } from "../lib/household/refusals";

// Every shared-budget action other than Save says why it didn't happen, in plain words, in both
// languages (TECHNICAL 3.42; Save's reasons are in tests/resilience-cases.test.ts).

const calls = {
  createHousehold: vi.fn(),
  makeInvite: vi.fn(),
  setNickname: vi.fn(),
  setMemberCanEdit: vi.fn(),
  leaveHousehold: vi.fn(),
  saveShared: vi.fn(),
  joinHousehold: vi.fn(),
  shareMyWorth: vi.fn(),
};
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ refresh: () => {}, push: () => {} }) }));
vi.mock("../app/budget/shared/actions", () => ({
  createHousehold: (...a: unknown[]) => calls.createHousehold(...a),
  makeInvite: (...a: unknown[]) => calls.makeInvite(...a),
  setNickname: (...a: unknown[]) => calls.setNickname(...a),
  setMemberCanEdit: (...a: unknown[]) => calls.setMemberCanEdit(...a),
  leaveHousehold: (...a: unknown[]) => calls.leaveHousehold(...a),
  saveShared: (...a: unknown[]) => calls.saveShared(...a),
  joinHousehold: (...a: unknown[]) => calls.joinHousehold(...a),
  shareMyWorth: (...a: unknown[]) => calls.shareMyWorth(...a),
  getMyShared: async () => null,
}));
vi.mock("../lib/profile/ProfileProvider", () => ({ useProfile: () => ({ profile: { assets: [], debts: [] }, ready: true, syncState: "idle", retrySync: () => {} }) }));

const { SharedBudget } = await import("../app/budget/shared/SharedBudget");
const { JoinForm } = await import("../app/budget/shared/join/JoinForm");
const { HouseholdWorth } = await import("../app/net-worth/HouseholdWorth");

const ME = "aaaaaaaa-2222-4333-8444-555555555555";
const household = {
  id: "11111111-2222-4333-8444-555555555555",
  data: { ...EMPTY_SHARED, bills: [{ id: "b1", name: "Rent", amount: 1800, every: "month" as const, day: 1, month: 1 }] },
  members: [{ userId: ME, nickname: "Sam", isMe: true, canEdit: true, worth: null }],
  updatedAt: "2026-12-22T10:00:00Z",
};

const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const button = (root: HTMLElement, name: string) => [...root.querySelectorAll("button, a")].find((b) => b.textContent === name) ?? null;
const alertText = (root: HTMLElement) => [...root.querySelectorAll('[role="alert"]')].map((n) => n.textContent).join(" ");

beforeEach(() => {
  window.localStorage.clear();
  Object.values(calls).forEach((f) => f.mockReset());
});
afterEach(() => {
  document.body.innerHTML = "";
});

describe("refusal reasons", () => {
  it("checks sign-in, membership and the right to change it, in that order", () => {
    expect(memberRefusal({ signedIn: false, member: { canEdit: true } })).toBe("signedOut");
    expect(memberRefusal({ signedIn: true, member: null })).toBe("notMember");
    expect(memberRefusal({ signedIn: true, member: { canEdit: false }, needsEdit: true })).toBe("lookOnly");
    expect(memberRefusal({ signedIn: true, member: { canEdit: false } })).toBeNull();
    expect(memberRefusal({ signedIn: true, member: { canEdit: true }, needsEdit: true })).toBeNull();
  });

  it("reads each refusal the database raises", () => {
    expect(refusalFrom("not signed in")).toBe("signedOut");
    expect(refusalFrom("already in a household")).toBe("already");
    expect(refusalFrom("household full")).toBe("full");
    expect(refusalFrom("too many open invites")).toBe("tooManyInvites");
    expect(refusalFrom("invite not valid")).toBe("inviteUsed");
    expect(refusalFrom("someone must keep it up")).toBe("lastEditor");
    expect(refusalFrom("not in a household")).toBe("notMember");
    expect(refusalFrom("not allowed")).toBe("error");
    expect(refusalFrom(undefined)).toBe("error");
  });

  const reasons: ActionRefusal[] = ["signedOut", "notMember", "lookOnly", "inviteUsed", "already", "full", "tooManyInvites", "lastEditor", "network", "error"];
  for (const [locale, t] of [["en", en], ["fr", fr]] as const) {
    it(`every reason has its own sentence, and only "error" is the generic one (${locale})`, () => {
      const said = reasons.map((r) => refusalMessage(r, t.shared));
      expect(said.every((m) => typeof m === "string" && m.length > 10)).toBe(true);
      expect(new Set(said).size).toBe(reasons.length);
      expect(said.filter((m) => m === t.shared.error)).toHaveLength(1);
    });
  }
});

describe("the shared budget page says why an action didn't happen", () => {
  it("start: already in one (fr)", async () => {
    calls.createHousehold.mockResolvedValue({ ok: false, reason: "already" });
    const r = render(SharedBudget, { t: fr, locale: "fr" as const, household: null });
    click(button(r.container, fr.shared.start));
    await flush();
    expect(alertText(r.container)).toContain(fr.shared.joinAlready);
    expect(alertText(r.container)).not.toContain(fr.shared.error);
  });

  it("invite link: the connection dropped", async () => {
    calls.makeInvite.mockRejectedValue(new TypeError("Failed to fetch"));
    const r = render(SharedBudget, { t: en, locale: "en", household });
    click(button(r.container, en.shared.makeInvite));
    await flush();
    expect(alertText(r.container)).toContain(en.shared.actNetwork);
  });

  it("invite link: made look only by someone else meanwhile", async () => {
    calls.makeInvite.mockResolvedValue({ ok: false, reason: "lookOnly" });
    const r = render(SharedBudget, { t: en, locale: "en", household });
    click(button(r.container, en.shared.makeInvite));
    await flush();
    expect(alertText(r.container)).toContain(en.shared.actLookOnly);
  });

  it("name: the sign-in ended, with a way to sign in again", async () => {
    calls.setNickname.mockResolvedValue({ ok: false, reason: "signedOut" });
    const r = render(SharedBudget, { t: en, locale: "en", household });
    click(button(r.container, en.shared.saveNickname));
    await flush();
    expect(alertText(r.container)).toContain(en.shared.actSignedOut);
    expect(button(r.container, en.shared.signInAgain)?.getAttribute("href")).toBe("/sign-in");
  });

  it("who keeps it up: no longer a member drops the draft and offers the latest version", async () => {
    calls.setMemberCanEdit.mockResolvedValue({ ok: false, reason: "notMember" });
    window.localStorage.setItem(SHARED_DRAFT_KEY, JSON.stringify({ householdId: household.id, seen: household.updatedAt, data: household.data }));
    const r = render(SharedBudget, { t: en, locale: "en", household });
    click(button(r.container, en.shared.makeLookOnly));
    await flush();
    expect(alertText(r.container)).toContain(en.shared.actNotMember);
    expect(button(r.container, en.shared.loadLatest)).not.toBeNull();
    expect(window.localStorage.getItem(SHARED_DRAFT_KEY)).toBeNull();
  });

  it("who keeps it up: the last person who keeps it up", async () => {
    calls.setMemberCanEdit.mockResolvedValue({ ok: false, reason: "lastEditor" });
    const r = render(SharedBudget, { t: en, locale: "en", household });
    click(button(r.container, en.shared.makeLookOnly));
    await flush();
    expect(alertText(r.container)).toContain(en.shared.lastEditor);
  });

  it("save: the connection dropped, and the changes stay on this device", async () => {
    calls.saveShared.mockRejectedValue(new TypeError("Failed to fetch"));
    const r = render(SharedBudget, { t: en, locale: "en", household });
    click(button(r.container, en.shared.save));
    await flush();
    expect(alertText(r.container)).toContain(en.shared.saveNetwork);
  });
});

describe("joining and sharing net worth say why too", () => {
  it("join: the invite expired or was used (fr)", async () => {
    calls.joinHousehold.mockResolvedValue({ ok: false, reason: "inviteUsed" });
    const r = render(JoinForm, { t: fr, token: "a".repeat(64) });
    click(button(r.container, fr.shared.join));
    await flush();
    expect(alertText(r.container)).toContain(fr.shared.joinInvalid);
  });

  it("join: the connection dropped", async () => {
    calls.joinHousehold.mockRejectedValue(new TypeError("Failed to fetch"));
    const r = render(JoinForm, { t: en, token: "a".repeat(64) });
    click(button(r.container, en.shared.join));
    await flush();
    expect(alertText(r.container)).toContain(en.shared.actNetwork);
  });

  it("net worth: no longer in the shared budget", async () => {
    calls.shareMyWorth.mockResolvedValue({ ok: false, reason: "notMember" });
    const r = render(HouseholdWorth, { t: en, locale: "en", members: [{ nickname: "Sam", isMe: true, worth: null }] });
    click(button(r.container, en.household.share));
    await flush();
    expect(r.container.textContent).toContain(en.shared.actNotMember);
  });
});
