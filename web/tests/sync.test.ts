import { describe, expect, it } from "vitest";
import { RETRY_MS, SAVE_DELAY_MS, createSync, onSignInChoice, type SyncState } from "../lib/profile/sync";

// Saving the profile to the signed-in account (docs/RESILIENCE.md cases 1, 4, 7 and 14): a failed
// save says so, keeps the change on this device, and tries again, by itself and on Retry.

function harness(results: Array<boolean | "throw">, online = true) {
  const states: SyncState[] = [];
  const sent: unknown[] = [];
  const marks: boolean[] = [];
  let now = 0;
  const timers: Array<{ id: number; at: number; fn: () => void }> = [];
  let nextId = 1;
  const net = { online };
  const sync = createSync<{ v: number } | null>({
    save: async (p) => {
      sent.push(p);
      const r = results.shift() ?? true;
      if (r === "throw") throw new Error("network");
      return { ok: r };
    },
    onState: (s) => states.push(s),
    markUnsaved: (u) => marks.push(u),
    isOnline: () => net.online,
    setTimer: (fn, ms) => {
      const id = nextId++;
      timers.push({ id, at: now + ms, fn });
      return id;
    },
    clearTimer: (id) => {
      const i = timers.findIndex((t) => t.id === id);
      if (i >= 0) timers.splice(i, 1);
    },
  });
  const advance = async (ms: number) => {
    now += ms;
    for (;;) {
      const due = timers.filter((t) => t.at <= now).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      timers.splice(timers.indexOf(due), 1);
      due.fn();
      await Promise.resolve();
      await Promise.resolve();
    }
    await new Promise((r) => setTimeout(r, 0));
  };
  return { sync, states, sent, marks, advance, net, pending: () => timers.length };
}

describe("saving the profile to the account", () => {
  it("waits for typing to stop, then sends only the newest profile", async () => {
    const h = harness([true]);
    h.sync.push({ v: 1 });
    h.sync.push({ v: 2 });
    await h.advance(SAVE_DELAY_MS);
    expect(h.sent).toEqual([{ v: 2 }]);
    expect(h.states).toEqual(["saving", "saved"]);
    expect(h.marks).toEqual([true, true, false]);
  });

  it("a failed save says failed, keeps the change marked as not saved, and tries again by itself", async () => {
    const h = harness([false, true]);
    h.sync.push({ v: 1 });
    await h.advance(SAVE_DELAY_MS);
    expect(h.states.at(-1)).toBe("failed");
    expect(h.marks.at(-1)).toBe(true);
    await h.advance(RETRY_MS);
    expect(h.sent).toEqual([{ v: 1 }, { v: 1 }]);
    expect(h.states.at(-1)).toBe("saved");
    expect(h.marks.at(-1)).toBe(false);
  });

  it("a save that throws (Supabase down) counts as failed, and Retry sends it at once", async () => {
    const h = harness(["throw", true]);
    h.sync.push({ v: 1 });
    await h.advance(SAVE_DELAY_MS);
    expect(h.states.at(-1)).toBe("failed");
    h.sync.retry();
    await h.advance(0);
    expect(h.states.at(-1)).toBe("saved");
    expect(h.pending()).toBe(0);
  });

  it("offline: nothing is sent, it says failed, and the connection coming back sends it", async () => {
    const h = harness([true], false);
    h.sync.push({ v: 1 });
    await h.advance(SAVE_DELAY_MS);
    expect(h.sent).toEqual([]);
    expect(h.states).toEqual(["failed"]);
    h.net.online = true;
    h.sync.retry();
    await h.advance(0);
    expect(h.sent).toEqual([{ v: 1 }]);
    expect(h.states.at(-1)).toBe("saved");
  });

  it("Retry with nothing waiting sends nothing", async () => {
    const h = harness([]);
    h.sync.retry();
    await h.advance(RETRY_MS);
    expect(h.sent).toEqual([]);
  });

  it("clearing the profile (null) is saved like any change", async () => {
    const h = harness([true]);
    h.sync.push(null);
    await h.advance(SAVE_DELAY_MS);
    expect(h.sent).toEqual([null]);
  });
});

describe("which copy wins when a signed-in page opens", () => {
  it("the account's copy, normally", () => {
    expect(onSignInChoice({ accountHas: true, localHas: true, localUnsaved: false })).toBe("account");
  });
  it("this device's copy when it holds changes the account never got", () => {
    expect(onSignInChoice({ accountHas: true, localHas: true, localUnsaved: true })).toBe("upload");
  });
  it("a browser-only profile is sent up to an empty account", () => {
    expect(onSignInChoice({ accountHas: false, localHas: true, localUnsaved: false })).toBe("upload");
    expect(onSignInChoice({ accountHas: false, localHas: false, localUnsaved: false })).toBe("nothing");
  });
});
