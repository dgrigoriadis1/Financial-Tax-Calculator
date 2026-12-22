import { describe, expect, it } from "vitest";
import { freshnessLine, pendingFor, reapply, rollBack, sameValue } from "../lib/profile/optimistic";
import { SAVE_DELAY_MS, createSync, type SyncState } from "../lib/profile/sync";

// Backlog 35 (docs/design/speed.md tips 2 and 3): taps show at once and are put back when the
// account save fails; signed-in pages open on last time's figures, then refresh, and never show
// stale figures as fresh.

type P = { stacks: string[]; tour: string; income: number };
const BASE: P = { stacks: ["found", "pay"], tour: "seen", income: 50000 };

describe("optimistic taps and their rollback", () => {
  it("puts a failed tap back as it was", () => {
    const moved = { ...BASE, stacks: ["pay", "found"] };
    const { profile, undone } = rollBack(moved, [pendingFor(BASE, { stacks: moved.stacks })]);
    expect(profile).toEqual(BASE);
    expect(undone).toHaveLength(1);
  });

  it("puts several taps on the same thing back to the first value, newest first", () => {
    const a = { ...BASE, stacks: ["pay", "found"] };
    const b = { ...a, stacks: ["pay"] };
    const { profile, undone } = rollBack(b, [pendingFor(BASE, { stacks: a.stacks }), pendingFor(a, { stacks: b.stacks })]);
    expect(profile.stacks).toEqual(BASE.stacks);
    expect(undone).toHaveLength(2);
  });

  it("never undoes a typed figure, or a tap that something newer replaced", () => {
    const tapped = { ...BASE, tour: "due" };
    const typed = { ...tapped, income: 61000, tour: "seen" };
    const { profile, undone } = rollBack(typed, [pendingFor(BASE, { tour: "due" })]);
    expect(profile).toEqual(typed);
    expect(undone).toEqual([]);
  });

  it("Retry applies the taps that were put back again", () => {
    const moved = { ...BASE, stacks: ["pay", "found"] };
    const { profile, undone } = rollBack(moved, [pendingFor(BASE, { stacks: moved.stacks })]);
    expect(reapply(profile, undone)).toEqual(moved);
  });

  it("compares profiles by their figures, not their key order", () => {
    expect(sameValue({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 })).toBe(true);
    expect(sameValue({ a: 1 }, { a: 2 })).toBe(false);
    expect(sameValue([1], { 0: 1 })).toBe(false);
  });
});

/** The one save path (lib/profile/sync.ts) with a rollback, as ProfileProvider wires it. */
function harness(results: boolean[], start: P) {
  const states: SyncState[] = [];
  const sent: P[] = [];
  const marks: boolean[] = [];
  const timers: Array<{ id: number; fn: () => void }> = [];
  let id = 0;
  const shown = { p: start };
  const account = start;
  let pending: ReturnType<typeof pendingFor<P>>[] = [];
  let undone: ReturnType<typeof pendingFor<P>>[] = [];
  const sync = createSync<P>({
    save: async (p) => {
      sent.push(p);
      return { ok: results.shift() ?? true };
    },
    onState: (s) => {
      states.push(s);
      if (s === "saved") pending = [];
    },
    markUnsaved: (u) => marks.push(u),
    isOnline: () => true,
    setTimer: (fn) => {
      timers.push({ id: ++id, fn });
      return id;
    },
    clearTimer: (tid) => {
      const i = timers.findIndex((t) => t.id === tid);
      if (i >= 0) timers.splice(i, 1);
    },
    rollback: (p) => {
      if (pending.length === 0) return { p };
      const back = rollBack(shown.p, pending);
      pending = [];
      undone = back.undone;
      shown.p = back.profile;
      return sameValue(back.profile, account) ? null : { p: back.profile };
    },
  });
  const tap = (change: Partial<P>) => {
    pending.push(pendingFor(shown.p, change));
    shown.p = { ...shown.p, ...change };
    sync.push(shown.p);
  };
  const type = (change: Partial<P>) => {
    shown.p = { ...shown.p, ...change };
    sync.push(shown.p);
  };
  const fire = async () => {
    const t = timers.shift();
    t?.fn();
    await new Promise((r) => setTimeout(r, 0));
  };
  return { sync, states, sent, marks, shown, tap, type, fire, undone: () => undone, timers };
}

describe("a failed save with optimistic taps", () => {
  it("shows the tap at once, then rolls it back with a message and nothing left to save", async () => {
    const h = harness([false], BASE);
    h.tap({ stacks: ["pay", "found"] });
    expect(h.shown.p.stacks).toEqual(["pay", "found"]);
    await h.fire();
    expect(h.sent).toHaveLength(1);
    expect(h.shown.p).toEqual(BASE);
    expect(h.states).toEqual(["saving", "rolledBack"]);
    expect(h.marks.at(-1)).toBe(false);
    expect(h.timers).toHaveLength(0);
    expect(h.undone()).toHaveLength(1);
  });

  it("keeps typed figures waiting while the tap beside them is put back", async () => {
    const h = harness([false, true], BASE);
    h.type({ income: 72000 });
    h.tap({ tour: "due" });
    await h.fire();
    expect(h.shown.p).toEqual({ ...BASE, income: 72000 });
    expect(h.states).toEqual(["saving", "failed"]);
    // Retry by itself (the RETRY_MS timer) sends the typed figure without the tap.
    await h.fire();
    expect(h.sent.at(-1)).toEqual({ ...BASE, income: 72000 });
    expect(h.states.at(-1)).toBe("saved");
  });

  it("a save that works keeps the tap", async () => {
    const h = harness([true], BASE);
    h.tap({ stacks: ["pay"] });
    await h.fire();
    expect(h.shown.p.stacks).toEqual(["pay"]);
    expect(h.states).toEqual(["saving", "saved"]);
    expect(SAVE_DELAY_MS).toBeGreaterThan(0);
  });
});

describe("last time's figures, then the account's", () => {
  it("says nothing while signed out or before the account answers", () => {
    expect(freshnessLine({ kind: "stale" }, false, "2026-12-21T10:00:00Z")).toBeNull();
    expect(freshnessLine({ kind: "device" }, true, "2026-12-21T10:00:00Z")).toBeNull();
  });

  it("says updated only when the account's figures differed", () => {
    expect(freshnessLine({ kind: "fresh", changed: true }, true, null)).toEqual({ kind: "updated" });
    expect(freshnessLine({ kind: "fresh", changed: false }, true, null)).toBeNull();
  });

  it("a failed refresh keeps last time's figures with when they were last updated", () => {
    expect(freshnessLine({ kind: "stale" }, true, "2026-12-21T10:00:00Z")).toEqual({ kind: "lastUpdated", at: "2026-12-21T10:00:00Z" });
    expect(freshnessLine({ kind: "stale" }, true, null)).toEqual({ kind: "deviceOnly" });
  });
});
