// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { en, fr } from "../lib/i18n/dictionaries";
import { SHARED_DRAFT_KEY, keepDraft, parseDraft, readDraft } from "../lib/household/draft";
import { EMPTY_SHARED } from "../lib/household/schema";
import { refusalFrom, refusalMessage } from "../lib/household/refusals";

// Security review of the shared budget's refusal path, Dec 22, 2026 (docs/SECURITY-LAUNCH.md, TECHNICAL 3.44):
// refusals tell an outsider nothing about who or what exists, invite codes are checked on the server, and the
// draft kept on the device holds only the shared items.

const TOKEN = "a".repeat(64);
const HOME = "11111111-2222-4333-8444-555555555555";
const ME = "aaaaaaaa-2222-4333-8444-555555555555";

const env = {
  user: { id: ME } as { id: string } | null,
  member: null as { can_edit: boolean } | null,
  rpc: vi.fn(),
  cookieDeleted: vi.fn(),
};
vi.mock("next/headers", () => ({ cookies: async () => ({ delete: env.cookieDeleted, set: vi.fn() }) }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`REDIRECT ${to}`); } }));
vi.mock("@/lib/audit", () => ({ logEvent: async () => {} }));
vi.mock("@/lib/supabase/server", () => ({
  getUser: async () => {
    const chain = {
      select: () => chain,
      eq: () => chain,
      maybeSingle: async () => ({ data: env.member }),
    };
    return { supabase: { rpc: env.rpc, from: () => chain }, user: env.user };
  },
}));

const { joinHousehold, makeInvite, setMemberCanEdit } = await import("../app/budget/shared/actions");

beforeEach(() => {
  env.user = { id: ME };
  env.member = null;
  env.rpc = vi.fn(async () => ({ data: HOME, error: null }));
  env.cookieDeleted = vi.fn();
  window.localStorage.clear();
});

describe("invite codes are checked on the server", () => {
  it("refuses a code that isn't 64 hex characters, or isn't text at all, before asking the database", async () => {
    for (const bad of ["", "abc", TOKEN.toUpperCase(), `${TOKEN}0`, [TOKEN], { toString: () => TOKEN }, null, 42]) {
      expect(await joinHousehold(bad as unknown as string, "Sam")).toEqual({ ok: false, reason: "inviteUsed" });
    }
    expect(env.rpc).not.toHaveBeenCalled();
  });

  it("a well-formed code still goes to the database, which checks its hash, use and expiry", async () => {
    expect(await joinHousehold(TOKEN, "Sam")).toEqual({ ok: true });
    expect(env.rpc).toHaveBeenCalledWith("join_household", { raw_token: TOKEN, my_nickname: "Sam" });
    expect(env.cookieDeleted).toHaveBeenCalled();
  });

  it("a made-up, used or expired code all get the same answer as a malformed one", async () => {
    env.rpc = vi.fn(async () => ({ data: null, error: { message: "invite not valid" } }));
    expect(await joinHousehold(TOKEN, "Sam")).toEqual({ ok: false, reason: "inviteUsed" });
  });

  it("signed out, nothing is tried and nothing is said about the code", async () => {
    env.user = null;
    expect(await joinHousehold(TOKEN, "Sam")).toEqual({ ok: false, reason: "signedOut" });
    expect(env.rpc).not.toHaveBeenCalled();
  });
});

describe("refusals tell someone outside a shared budget nothing about it", () => {
  it("someone in no shared budget can't make an invite, and learns only that they're not in one", async () => {
    expect(await makeInvite()).toEqual({ ok: false, reason: "notMember" });
    expect(env.rpc).not.toHaveBeenCalled();
  });

  it("changing access for someone outside your own shared budget is a plain error, never a hint they exist", async () => {
    env.member = { can_edit: true };
    env.rpc = vi.fn(async () => ({ data: null, error: { message: "not allowed" } }));
    expect(await setMemberCanEdit("bbbbbbbb-2222-4333-8444-555555555555", false)).toEqual({ ok: false, reason: "error" });
    expect(refusalFrom("not allowed")).toBe("error");
  });

  it("refuses a member id that isn't text before asking the database", async () => {
    env.member = { can_edit: true };
    expect(await setMemberCanEdit(["bbbbbbbb-2222-4333-8444-555555555555"] as unknown as string, false)).toEqual({ ok: false, reason: "error" });
    expect(env.rpc).not.toHaveBeenCalled();
  });

  it("the invite-not-valid sentence is one sentence for every case, and names no person, address or budget", () => {
    for (const t of [en, fr]) {
      const said = refusalMessage("inviteUsed", t.shared);
      expect(said).toBe(t.shared.joinInvalid);
      expect(said).not.toMatch(/@|full|plein|member|membre/i);
    }
  });
});

describe("the draft kept on this device holds only the shared items", () => {
  it("keeps the household id, the saved time and the cleaned items, and drops anything else", () => {
    const sneaky = {
      householdId: HOME,
      seen: "2026-12-22T10:00:00Z",
      data: { ...EMPTY_SHARED, bills: [{ id: "b1", name: "Rent", amount: 1800, every: "month", day: 1, month: 1 }], token: TOKEN },
      token: TOKEN,
      email: "sam@example.com",
      access_token: "eyJ",
    };
    const draft = parseDraft(JSON.stringify(sneaky), HOME)!;
    expect(Object.keys(draft).sort()).toEqual(["data", "householdId", "seen"]);
    expect(Object.keys(draft.data).sort()).toEqual(["bills", "planned", "shares", "split"]);
    keepDraft(draft);
    const stored = window.localStorage.getItem(SHARED_DRAFT_KEY)!;
    expect(stored).not.toContain(TOKEN);
    expect(stored).not.toContain("@");
    expect(stored).not.toContain("eyJ");
  });

  it("a draft for another shared budget is never shown, and is dropped", () => {
    keepDraft({ householdId: HOME, seen: "x", data: EMPTY_SHARED });
    expect(readDraft("22222222-2222-4333-8444-555555555555")).toBeNull();
    expect(window.localStorage.getItem(SHARED_DRAFT_KEY)).toBeNull();
  });
});
