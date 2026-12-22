/**
 * Saving the shared profile to the signed-in account, without ever losing a change
 * (docs/RESILIENCE.md cases 1, 4, 7 and 14; tester pass leftover from PR 156).
 *
 * The browser copy is always written first, so a change is never lost. The account copy is
 * saved a moment later. When that save fails (offline, Supabase asleep or erroring, sign-in
 * expired), the state turns "failed": the page says the change is kept on this device and will
 * be saved again, with a Retry button. It retries by itself when the connection comes back and
 * every RETRY_MS while it keeps failing. Only the newest profile is ever sent, once per attempt.
 *
 * Pure logic with the timers and the save passed in, so it's tested without a browser.
 */

/**
 * "signedOut" is a failed save because the sign-in ended (docs/RESILIENCE.md case 7): the change
 * is kept the same way, and the page asks the person to sign in again instead of only retrying.
 */
/**
 * "rolledBack" is a failed save whose only changes were optimistic taps (./optimistic.ts): they were
 * put back as they were, nothing else waits, and Retry applies them again (docs/design/speed.md tip 2).
 */
export type SyncState = "idle" | "saving" | "saved" | "failed" | "signedOut" | "rolledBack";

/** What a save answers. `reason` says why it was refused, when the server knows. */
export type SaveAnswer = { ok: boolean; reason?: "signedOut" };

export const SAVE_DELAY_MS = 800;
export const RETRY_MS = 30_000;

export interface SyncDeps<P> {
  save: (p: P) => Promise<SaveAnswer>;
  onState: (s: SyncState) => void;
  /** Marks this device as holding changes the account doesn't have yet (true) or not (false). */
  markUnsaved: (unsaved: boolean) => void;
  isOnline: () => boolean;
  setTimer: (fn: () => void, ms: number) => unknown;
  clearTimer: (id: unknown) => void;
  /**
   * Called when a save fails (not when the sign-in ended): puts optimistic changes back and answers
   * what should still wait for the account, or null when nothing is left to save. Left out, the
   * failed profile waits as it is.
   */
  rollback?: (sent: P) => { p: P } | null;
}

export interface Sync<P> {
  /** A new profile to save: waits SAVE_DELAY_MS for more typing, then saves the newest. */
  push: (p: P) => void;
  /** Saves the waiting profile now (the Retry button, or the connection coming back). */
  retry: () => void;
  /** Stops any timer, for when the page goes away. */
  stop: () => void;
}

export function createSync<P>(deps: SyncDeps<P>): Sync<P> {
  let waiting: { p: P } | null = null;
  let timer: unknown = null;
  let running = false;
  let again = false;

  const schedule = (ms: number) => {
    if (timer !== null) deps.clearTimer(timer);
    timer = deps.setTimer(() => {
      timer = null;
      void run();
    }, ms);
  };

  const fail = (signedOut = false) => {
    if (!signedOut && deps.rollback && waiting) {
      const left = deps.rollback(waiting.p);
      if (!left) {
        // Only optimistic taps were waiting, and they're back as they were: nothing to save.
        waiting = null;
        deps.markUnsaved(false);
        deps.onState("rolledBack");
        return;
      }
      waiting = left;
    }
    deps.onState(signedOut ? "signedOut" : "failed");
    // Try again by itself after a while; the connection coming back or Retry tries at once.
    schedule(RETRY_MS);
  };

  async function run(): Promise<void> {
    if (!waiting) return;
    if (running) {
      again = true;
      return;
    }
    if (!deps.isOnline()) {
      fail();
      return;
    }
    const { p } = waiting;
    running = true;
    deps.onState("saving");
    let ok = false;
    let signedOut = false;
    try {
      const answer = await deps.save(p);
      ok = answer.ok;
      signedOut = !ok && answer.reason === "signedOut";
    } catch {
      ok = false;
    }
    running = false;
    // A newer change came in while this one was saving: that one goes next, on its own timer,
    // or at once if its timer already fired during this save.
    if (waiting && waiting.p !== p) {
      if (again) {
        again = false;
        void run();
      }
      return;
    }
    again = false;
    if (ok) {
      waiting = null;
      deps.markUnsaved(false);
      deps.onState("saved");
    } else {
      fail(signedOut);
    }
  }

  return {
    push(p) {
      waiting = { p };
      deps.markUnsaved(true);
      schedule(SAVE_DELAY_MS);
    },
    retry() {
      if (!waiting) return;
      if (timer !== null) deps.clearTimer(timer);
      timer = null;
      void run();
    },
    stop() {
      if (timer !== null) deps.clearTimer(timer);
      timer = null;
    },
  };
}

/**
 * Which copy wins when a signed-in page opens: the account's, unless this device holds changes
 * that never reached the account (a save failed, or the page closed before it ran). Then this
 * device's copy is sent up, so nothing typed is lost.
 */
export function onSignInChoice(args: { accountHas: boolean; localHas: boolean; localUnsaved: boolean }): "account" | "upload" | "nothing" {
  if (args.localHas && args.localUnsaved) return "upload";
  if (args.accountHas) return "account";
  return args.localHas ? "upload" : "nothing";
}
