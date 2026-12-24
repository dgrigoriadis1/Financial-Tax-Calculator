"use client";

import { useReducedMotion, useScroll, useTransform } from "motion/react";
import { useEffect, type RefObject } from "react";

/**
 * Design step 20 (Dimitri's Dec 24, 2026 "make phones dynamic" reel), on the website: the opening's phone starts
 * tilted 3° and the computer hero's stack 6°, and each settles flat as you scroll the first screen away. It follows
 * the scroll exactly, forwards and back. The starting tilt is in the CSS, so the first paint never jumps; this
 * only writes the scroll's angle to `--settle`. With Reduce motion the CSS shows the resting frame, flat.
 */

/** How far down the page (CSS pixels) the tilt takes to settle flat. */
export const SETTLE_RANGE = 320;

/** The angle (degrees) at a scroll position, from `from` at the top to flat at SETTLE_RANGE. */
export function settleAngle(from: number, y: number, range = SETTLE_RANGE): number {
  if (y <= 0) return from;
  if (y >= range) return 0;
  return from * (1 - y / range);
}

export function useScrollSettle(ref: RefObject<HTMLElement | null>, from: number): void {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const deg = useTransform(scrollY, (y) => settleAngle(from, y));
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    el.style.setProperty("--settle", String(deg.get()));
    const stop = deg.on("change", (v) => el.style.setProperty("--settle", String(v)));
    return () => {
      stop();
      el.style.removeProperty("--settle");
    };
  }, [ref, deg, reduce]);
}
