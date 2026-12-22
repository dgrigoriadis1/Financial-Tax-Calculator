import { describe, expect, it } from "vitest";
import { feedbackSchema } from "../lib/feedback/schema";
import { draftDiffers, parseDraft } from "../lib/household/draft";
import { EMPTY_SHARED, nicknameSchema, parseShared, saveRefusal } from "../lib/household/schema";
import { parseBudget } from "../lib/budget/schema";
import { parseGoals } from "../lib/goals/schema";
import { addPoint } from "../lib/networth/history";
import { MAX_ASSETS } from "../lib/networth/engine";
import { EMPTY_PROFILE, MAX_DEBTS, parseProfile } from "../lib/profile/schema";
import { RETRY_MS, SAVE_DELAY_MS, createSync, onSignInChoice, type SyncState } from "../lib/profile/sync";
import { charCount, cleanMessage, cleanText, firstChars } from "../lib/security/text";
import { isRememberableMerchant, merchantKey } from "../lib/statement/parse";
import { MAX_TYPED_AMOUNT, typedAmount, typedMoney } from "../lib/ui/money";

// docs/RESILIENCE.md cases 12 (permissions change while a page is open), 13 (huge or odd input)
// and 14 (the app closed mid-action), backlog item 27. The browser side is in e2e/resilience.spec.ts.

const ESSAY = "Lorem ipsum dolor sit amet. ".repeat(4000); // about 112,000 characters
const FAMILY = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}"; // one family emoji, eight UTF-16 units
const SMILE = "\u{1F600}";
const NUL = String.fromCharCode(0);
const RLO = String.fromCharCode(0x202e);
const LONE_HIGH = "\ud83d";
const FULL_ASSET = { kind: "tfsa", name: "", value: 0, feePct: 0, accountFee: 0, interest: 0, eligDiv: 0, nonEligDiv: 0, stocksPct: 0 };

/** What Postgres refuses in a jsonb or text value: a NUL, or half a surrogate pair. */
const databaseSafe = (s: string) => !s.includes(NUL) && !/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/.test(s);

describe("case 13: cleaning typed text", () => {
  it("keeps emoji, accents and other languages", () => {
    expect(cleanText(`Épicerie ${SMILE} 東京 café`, 60)).toBe(`Épicerie ${SMILE} 東京 café`);
  });

  it("turns a pasted paragraph into one line and caps a pasted essay at the limit", () => {
    expect(cleanText("  Rent\n\n\tand   hydro", 60)).toBe("Rent and hydro");
    expect(cleanText("   ", 60)).toBe("");
    const out = cleanText(ESSAY, 60);
    expect(charCount(out)).toBeLessThanOrEqual(60);
    expect(out.startsWith("Lorem ipsum")).toBe(true);
  });

  it("keeps the space a person just typed, so a name typed word by word saved as they go comes out right", () => {
    let name = "";
    for (const ch of "Rent and hydro") name = cleanText(name + ch, 60);
    expect(name).toBe("Rent and hydro");
    let goal = "";
    for (const ch of "Trip to Japan") goal = parseGoals([{ id: "g1", name: goal + ch, kind: "trip", target: 1, saved: 0, date: "2028-06", pace: "around" }])[0].name;
    expect(goal).toBe("Trip to Japan");
  });

  it("drops control characters, direction overrides, byte-order marks and angle brackets", () => {
    expect(cleanText(`a${NUL}b${RLO}c\ufeffd<script>`, 60)).toBe("abcdscript");
    expect(cleanText(String.fromCharCode(7, 27, 127, 0x85, 0x2066), 60)).toBe("");
  });

  it("never cuts an emoji in half, and counts a family emoji as one character", () => {
    const name = "x".repeat(59) + SMILE + "tail";
    const out = cleanText(name, 60);
    expect(out).toBe("x".repeat(59) + SMILE);
    expect(databaseSafe(out)).toBe(true);
    expect(firstChars(FAMILY.repeat(3), 2)).toBe(FAMILY.repeat(2));
    expect(charCount(FAMILY)).toBe(1);
  });

  it("drops half an emoji already in the text", () => {
    expect(cleanText(`ab${LONE_HIGH}c`, 60)).toBe("abc");
    expect(databaseSafe(cleanText(`${LONE_HIGH}`.repeat(50), 40))).toBe(true);
  });

  it("gives an empty name for anything that isn't text", () => {
    for (const raw of [null, undefined, 42, {}, [], true]) expect(cleanText(raw, 40)).toBe("");
  });

  it("a feedback message keeps its lines but loses invisible characters", () => {
    expect(cleanMessage(`Line one\r\nLine two${NUL}${RLO}`)).toBe("Line one\nLine two");
    expect(feedbackSchema.safeParse({ message: `Hi${NUL}` }).data?.message).toBe("Hi");
    expect(feedbackSchema.safeParse({ message: `${NUL}${RLO}  ` }).success).toBe(false);
    expect(feedbackSchema.safeParse({ message: "a".repeat(2001) }).success).toBe(false);
    expect(feedbackSchema.safeParse({ message: "a".repeat(2000) }).success).toBe(true);
  });
});

describe("case 13: every saved text field is capped and safe for the database", () => {
  const odd = `${ESSAY}${NUL}${RLO}${LONE_HIGH}<b>`;

  it("budget costs and planned items", () => {
    const b = parseBudget({
      bills: [{ id: "a1", name: odd, amount: "9".repeat(50), every: "month", day: 1, month: 1 }],
      planned: [{ id: "p1", name: "x".repeat(59) + SMILE, amount: 1e50, date: "2027-01-01", yearly: false, kind: "gift" }],
    });
    expect(charCount(b.bills[0].name)).toBeLessThanOrEqual(60);
    expect(databaseSafe(b.bills[0].name)).toBe(true);
    expect(b.bills[0].name).not.toMatch(/[<>]/);
    expect(b.bills[0].amount).toBeLessThanOrEqual(10_000_000);
    expect(b.planned[0].name).toBe("x".repeat(59) + SMILE);
    expect(Number.isFinite(b.planned[0].amount)).toBe(true);
  });

  it("goals, net worth accounts and notes, RESP names, nicknames and shared items", () => {
    const goals = parseGoals([{ id: "g1", name: odd, kind: "trip", target: "1e999", saved: -5, date: "2028-06", pace: "around" }]);
    expect(charCount(goals[0].name)).toBeLessThanOrEqual(60);
    expect(databaseSafe(goals[0].name)).toBe(true);
    expect(goals[0].target).toBe(0); // Infinity is not a number Anna keeps
    expect(goals[0].saved).toBe(0);

    const p = parseProfile({
      assets: [{ ...FULL_ASSET, name: odd, value: "1".repeat(50) }],
      guard: { resp: [{ name: odd, lifetimeIn: 1, yearIn: 1, age: 3 }] },
      worthHistory: [{ month: "2026-01", net: -1e60, note: odd }],
    });
    expect(charCount(p.assets[0].name)).toBeLessThanOrEqual(40);
    expect(p.assets[0].value).toBe(100_000_000);
    expect(databaseSafe(p.guard.resp[0].name)).toBe(true);
    expect(p.worthHistory[0].net).toBe(-100_000_000);
    expect(charCount(p.worthHistory[0].note)).toBeLessThanOrEqual(60);
    expect(databaseSafe(JSON.stringify(p))).toBe(true);

    expect(charCount(addPoint([], "2026-02", 5, odd)[0].note)).toBeLessThanOrEqual(60);
    expect(nicknameSchema.parse(odd).length).toBeLessThanOrEqual(40);
    expect(databaseSafe(nicknameSchema.parse(odd))).toBe(true);
    const shared = parseShared({ bills: [{ id: "b1", name: odd, amount: 1e40, every: "month", day: 40, month: 13 }] });
    expect(databaseSafe(shared.bills[0].name)).toBe(true);
    expect(shared.bills[0].day).toBeLessThanOrEqual(31);
  });

  it("a merchant name with half an emoji or a control character is never remembered as is", () => {
    const key = merchantKey(`CAFÉ ${LONE_HIGH}${NUL} MTL`);
    expect(databaseSafe(key)).toBe(true);
    expect(isRememberableMerchant(`CAFE${NUL}`)).toBe(false);
    expect(isRememberableMerchant("CAFE MTL")).toBe(true);
  });

  it("a profile with 10,000 accounts, 10,000 debts and 50-digit numbers loads fast and stays small", () => {
    const many = Array.from({ length: 10_000 }, (_, i) => ({ ...FULL_ASSET, kind: "card", balance: "9".repeat(50), rate: 1e9, name: `n${i}`, value: 1e300 }));
    const started = performance.now();
    const p = parseProfile({ assets: many, debts: many, income: "9".repeat(50), rrsp: "Infinity", spend: { groceries: "NaN", gas: -3 } });
    expect(performance.now() - started).toBeLessThan(2000);
    expect(p.assets.length).toBeLessThanOrEqual(MAX_ASSETS);
    expect(p.debts.length).toBeLessThanOrEqual(MAX_DEBTS);
    expect(p.debts[0].rate).toBeLessThanOrEqual(60);
    expect(p.income).toBe(100_000_000);
    expect(p.rrsp).toBe(0);
    expect(p.spend).toEqual({});
  });

  it("a stored profile that isn't JSON, or is junk, loads as empty instead of crashing", () => {
    expect(parseProfile("{not json")).toEqual(EMPTY_PROFILE);
    expect(parseProfile(`${SMILE}`.repeat(1000))).toEqual(EMPTY_PROFILE);
    expect(parseProfile([1, 2, 3])).toEqual(EMPTY_PROFILE);
  });
});

describe("case 13: number fields", () => {
  it("a plain number field holds a pasted 50-digit number, 1e50 or Infinity at the largest amount, and junk at 0", () => {
    expect(typedAmount("9".repeat(50))).toBe(MAX_TYPED_AMOUNT);
    expect(typedAmount("1e50")).toBe(MAX_TYPED_AMOUNT);
    expect(typedAmount("Infinity")).toBe(0);
    expect(typedAmount(`12${SMILE}`)).toBe(0);
    expect(typedAmount("-40")).toBe(0);
    expect(typedAmount(" 1200 ")).toBe(1200);
  });

  it("the money field stops at the largest amount and says so; ordinary amounts don't", () => {
    const big = typedMoney("9".repeat(50), "en");
    expect(big.value).toBe(MAX_TYPED_AMOUNT);
    expect(big.text).toBe("100,000,000");
    expect(big.capped).toBe(true);
    expect(typedMoney("999,999,999.99", "en").capped).toBe(true);
    expect(typedMoney("100000000", "en").capped).toBeUndefined();
    expect(typedMoney(`70${SMILE}000 dollars!!`, "en")).toEqual({ text: "70,000", value: 70000 });
    expect(typedMoney("1e50", "fr").value).toBe(150);
  });
});

describe("case 12: permissions change while the shared budget is open", () => {
  const me = (canEdit: boolean) => ({ isMe: true, canEdit });
  const other = { isMe: false, canEdit: true };

  it("refuses the save with the reason, before anything is written", () => {
    expect(saveRefusal({ signedIn: false, home: null, seenUpdatedAt: "t1" })).toBe("signedOut");
    expect(saveRefusal({ signedIn: true, home: null, seenUpdatedAt: "t1" })).toBe("removed");
    expect(saveRefusal({ signedIn: true, home: { updatedAt: "t1", members: [other] }, seenUpdatedAt: "t1" })).toBe("removed");
    expect(saveRefusal({ signedIn: true, home: { updatedAt: "t1", members: [me(false), other] }, seenUpdatedAt: "t1" })).toBe("lookOnly");
    expect(saveRefusal({ signedIn: true, home: { updatedAt: "t2", members: [me(true)] }, seenUpdatedAt: "t1" })).toBe("conflict");
    expect(saveRefusal({ signedIn: true, home: { updatedAt: "t1", members: [me(true)] }, seenUpdatedAt: "t1" })).toBeNull();
  });

  it("removed comes before look-only, and look-only before a conflict, so the message names the bigger change", () => {
    expect(saveRefusal({ signedIn: true, home: { updatedAt: "t2", members: [me(false)] }, seenUpdatedAt: "t1" })).toBe("lookOnly");
  });
});

describe("cases 12 and 14: the shared budget's unsaved changes", () => {
  const ID = "11111111-2222-4333-8444-555555555555";
  const data = { ...EMPTY_SHARED, bills: [{ id: "b1", name: "Rent", amount: 1800, every: "month" as const, day: 1, month: 1 }] };

  it("reads back only a draft for this shared budget", () => {
    const raw = JSON.stringify({ householdId: ID, seen: "t1", data });
    expect(parseDraft(raw, ID)?.data.bills[0].name).toBe("Rent");
    expect(parseDraft(raw, "99999999-2222-4333-8444-555555555555")).toBeNull();
    expect(parseDraft("{broken", ID)).toBeNull();
    expect(parseDraft(null, ID)).toBeNull();
  });

  it("cleans a draft like any saved shared budget", () => {
    const raw = JSON.stringify({ householdId: ID, seen: "t1", data: { bills: [{ id: "b1", name: `x${NUL}${ESSAY}`, amount: 1e60, every: "month", day: 1, month: 1 }] } });
    const d = parseDraft(raw, ID)!;
    expect(charCount(d.data.bills[0].name)).toBeLessThanOrEqual(60);
    expect(Number.isFinite(d.data.bills[0].amount)).toBe(true);
  });

  it("offers a draft back only when it holds something the saved budget doesn't", () => {
    const d = parseDraft(JSON.stringify({ householdId: ID, seen: "t1", data }), ID);
    expect(draftDiffers(d, data)).toBe(false);
    expect(draftDiffers(d, EMPTY_SHARED)).toBe(true);
    expect(draftDiffers(null, data)).toBe(false);
  });
});

describe("cases 7 and 14: the profile save when the sign-in ended or the page closed", () => {
  function harness(answers: Array<{ ok: boolean; reason?: "signedOut" }>) {
    const states: SyncState[] = [];
    const marks: boolean[] = [];
    const timers: Array<{ at: number; fn: () => void }> = [];
    let now = 0;
    const sync = createSync<{ v: number }>({
      save: async () => answers.shift() ?? { ok: true },
      onState: (s) => states.push(s),
      markUnsaved: (u) => marks.push(u),
      isOnline: () => true,
      setTimer: (fn, ms) => timers.push({ at: now + ms, fn }),
      clearTimer: (id) => {
        timers.splice(Number(id) - 1, 1, { at: Infinity, fn: () => {} });
      },
    });
    const advance = async (ms: number) => {
      now += ms;
      for (const t of timers.filter((x) => x.at <= now)) {
        t.at = Infinity;
        t.fn();
        await new Promise((r) => setTimeout(r, 0));
      }
    };
    return { sync, states, marks, advance };
  }

  it("says the sign-in ended, keeps the change marked unsaved, and saves it once signed in again", async () => {
    const h = harness([{ ok: false, reason: "signedOut" }, { ok: true }]);
    h.sync.push({ v: 1 });
    await h.advance(SAVE_DELAY_MS);
    expect(h.states).toEqual(["saving", "signedOut"]);
    expect(h.marks).toEqual([true]);
    await h.advance(RETRY_MS);
    expect(h.states.at(-1)).toBe("saved");
    expect(h.marks.at(-1)).toBe(false);
  });

  it("a plain failure still reads as failed, not signed out", async () => {
    const h = harness([{ ok: false }]);
    h.sync.push({ v: 1 });
    await h.advance(SAVE_DELAY_MS);
    expect(h.states).toEqual(["saving", "failed"]);
  });

  it("after a reload, changes that never reached the account are sent up, not replaced by the account's older copy", () => {
    expect(onSignInChoice({ accountHas: true, localHas: true, localUnsaved: true })).toBe("upload");
    // A save that reached the account is shown as saved, not redone.
    expect(onSignInChoice({ accountHas: true, localHas: true, localUnsaved: false })).toBe("account");
  });
});
