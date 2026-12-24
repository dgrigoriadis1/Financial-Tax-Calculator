"use client";

import { useEffect, useState } from "react";

/**
 * Design step 19, moment 4: pulling Home down from the top re-reads the living profile from the account, and the
 * stack squeezes a few pixels while that runs, then settles back. With nothing to refresh (not signed in) the
 * gesture isn't listened for, so nothing moves.
 */

/** How far a finger has to pull down from the top of the page, in CSS pixels. */
export const PULL_DISTANCE = 64;
/** The squeeze shows at least this long (ms), so a quick answer doesn't flicker. */
export const PULL_HOLD_MS = 250;

/** Whether a finished pull should start a refresh: from the top of the page, far enough, and none running. */
export function pullStarts(startedAtTop: boolean, dy: number, running: boolean): boolean {
  return startedAtTop && dy >= PULL_DISTANCE && !running;
}

/** Listens for the pull on touch screens; true while the refresh runs. */
export function usePullToResync(resync: () => Promise<boolean>, enabled: boolean): boolean {
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    let start: number | null = null;
    let dy = 0;
    let running = false;
    let timer: number | undefined;
    const down = (e: TouchEvent) => {
      start = window.scrollY <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null;
      dy = 0;
    };
    const move = (e: TouchEvent) => {
      if (start !== null && e.touches.length === 1) dy = e.touches[0].clientY - start;
    };
    const up = () => {
      const go = pullStarts(start !== null, dy, running);
      start = null;
      if (!go) return;
      running = true;
      setBusy(true);
      const began = Date.now();
      void resync()
        .catch(() => false)
        .finally(() => {
          timer = window.setTimeout(() => {
            running = false;
            setBusy(false);
          }, Math.max(0, PULL_HOLD_MS - (Date.now() - began)));
        });
    };
    window.addEventListener("touchstart", down, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("touchend", up);
    window.addEventListener("touchcancel", up);
    return () => {
      window.removeEventListener("touchstart", down);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", up);
      window.removeEventListener("touchcancel", up);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [enabled, resync]);
  return busy;
}
