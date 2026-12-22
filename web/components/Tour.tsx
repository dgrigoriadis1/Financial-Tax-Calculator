"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { TOUR_TARGETS, tourNext, tourShows, tourSteps, tourWide, type TourStep } from "@/lib/profile/tour";
import { placeTip, TIP_MARGIN, type Box, type TipPlace } from "@/lib/ui/tour-place";

/** The first element for a tip that's drawn on screen, or null. */
export function findTourTarget(step: TourStep, root: ParentNode = document): HTMLElement | null {
  for (const selector of TOUR_TARGETS[step]) {
    for (const el of Array.from(root.querySelectorAll<HTMLElement>(selector))) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden") return el;
    }
  }
  return null;
}

const reduceMotion = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// Fixed and sticky parts (the pill, the top bar) are already on screen; scrolling to them would only move the page.
const pinned = (el: HTMLElement) => {
  for (let n: HTMLElement | null = el; n; n = n.parentElement) {
    const p = getComputedStyle(n).position;
    if (p === "fixed" || p === "sticky") return true;
  }
  return false;
};

/**
 * The quick tour after setup (Dimitri's idea 33, Dec 22, 2026: "showing a quick 30sec worth of where to tap,
 * what it means"). Design hand-off step 9 is the source of truth, over docs/design/onboarding.md where they
 * differ. Four tips on Home, one at a time: the first stack (Your stacks), the Budget stack (What's left), the
 * floating pill on phones or the top menu on computers (Get around), and the Profile tab, or the Profile link in
 * the top menu on computers (Your profile). Each tip has a title, one line, "1 of 4" at the top right, Skip tour
 * and Next; the last says Done, with "Replay any time in Settings" in place of Skip. When the Budget stack isn't
 * on this person's Home (`budget` false), that tip is left out and the counter reads "1 of 3".
 *
 * It asks nothing and never blocks the app: the dim is a shadow that takes no taps, so the page and the lit
 * part stay usable (tapping the lit part moves to the next tip). Focus moves into the tip, Tab stays in it,
 * Escape skips, and the tip says which part is lit. Reduce motion swaps tips without movement. Skipping or
 * finishing stores `tour: "seen"` in the one profile, so it shows once on every device; Settings replays it.
 */
export function Tour({ t, budget = true }: { t: Dictionary; budget?: boolean }) {
  const c = t.tour;
  const { profile, ready, update } = useProfile();
  const open = ready && tourShows(profile.tour);
  const [at, setAt] = useState(0);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [ring, setRing] = useState<Box | null>(null);
  const [place, setPlace] = useState<TipPlace | "middle" | null>(null);
  const tip = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const ids = useId();
  const steps = tourSteps(budget);
  const step = steps[Math.min(at, steps.length - 1)];
  const last = at >= steps.length - 1;

  const close = useCallback(() => {
    update({ tour: "seen" });
    setAt(0);
    // Back to the stacks, so keyboard users carry on from the part the tour started on.
    document.querySelector<HTMLElement>('[data-tour="stacks"] [tabindex="0"]')?.focus({ preventScroll: true });
  }, [update]);
  const advance = useCallback(() => {
    const n = tourNext(at, steps.length);
    if (n === "seen") close();
    else setAt(n);
  }, [at, steps.length, close]);

  const measure = useCallback(() => {
    if (!tip.current) return;
    const screen = { width: document.documentElement.clientWidth || window.innerWidth, height: window.innerHeight };
    const size = { width: tip.current.offsetWidth, height: tip.current.offsetHeight };
    const el = target && target.isConnected ? target : null;
    if (!el) {
      setRing(null);
      setPlace("middle");
      return;
    }
    const r = el.getBoundingClientRect();
    const box = { top: r.top, left: r.left, width: r.width, height: r.height };
    setRing(box);
    setPlace(placeTip(box, size, screen));
  }, [target]);

  // Each tip: find the part it points at and bring it into view.
  useLayoutEffect(() => {
    if (!open) return;
    const el = findTourTarget(step);
    setTarget(el);
    if (el && !pinned(el)) el.scrollIntoView({ block: "center", inline: "nearest", behavior: reduceMotion() ? "auto" : "smooth" });
  }, [open, step]);

  useLayoutEffect(() => {
    if (open) measure();
  }, [open, at, measure]);

  // Keep the ring and tip on the part while the page or the stacks scroll, or the screen turns.
  useEffect(() => {
    if (!open) return;
    let frame = 0;
    const onMove = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [open, measure]);

  // Tapping the lit part moves to the next tip (it still does what it always does).
  useEffect(() => {
    if (!open || !target) return;
    target.addEventListener("click", advance);
    return () => target.removeEventListener("click", advance);
  }, [open, target, advance]);

  // Escape skips the tour from anywhere on the page.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  // Focus moves to the tip's main button once it's placed, and again on each tip.
  const placed = place !== null;
  useEffect(() => {
    if (open && placed) next.current?.focus({ preventScroll: true });
  }, [open, placed, at]);

  if (!open) return null;

  // Tab and Shift+Tab stay inside the tip; Escape (above) is the way out.
  const trap = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !tip.current) return;
    const buttons = Array.from(tip.current.querySelectorAll<HTMLButtonElement>("button"));
    if (buttons.length === 0) return;
    const first = buttons[0];
    const end = buttons[buttons.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      end.focus();
    } else if (!e.shiftKey && document.activeElement === end) {
      e.preventDefault();
      first.focus();
    }
  };

  const copy = c.steps[tourWide(step, target) ? (step === "nav" ? "navWide" : "profileWide") : step];
  const px = (n: number) => `${Math.round(n)}px`;
  const tipStyle = (
    place === null
      ? {}
      : place === "middle"
        ? { "--tip-y": px(Math.max(TIP_MARGIN, (window.innerHeight - (tip.current?.offsetHeight ?? 0)) / 2)), "--tip-x": px(Math.max(TIP_MARGIN, ((document.documentElement.clientWidth || window.innerWidth) - (tip.current?.offsetWidth ?? 0)) / 2)) }
        : { "--tip-y": px(place.top), "--tip-x": px(place.left), "--pointer-x": px(place.pointerX) }
  ) as CSSProperties;
  const ringStyle = ring && ({ "--tour-y": px(ring.top), "--tour-x": px(ring.left), "--tour-w": px(ring.width), "--tour-h": px(ring.height) } as CSSProperties);

  return createPortal(
    <>
      {ring && <div className="tour-ring" aria-hidden="true" style={ringStyle!} />}
      <div
        key={at}
        ref={tip}
        className="tour-tip"
        role="dialog"
        aria-labelledby={`${ids}-title`}
        aria-describedby={`${ids}-count ${ids}-body ${ids}-where`}
        data-tour-step={step}
        data-placed={placed ? "true" : "false"}
        data-side={place && place !== "middle" ? place.side : "none"}
        style={tipStyle}
        onKeyDown={trap}
      >
        <div className="tour-head">
          <h2 className="tour-title" id={`${ids}-title`}>{copy.title}</h2>
          <p className="tour-count" id={`${ids}-count`}>{c.count.replace("{n}", String(at + 1)).replace("{total}", String(steps.length))}</p>
        </div>
        <p className="tour-body" id={`${ids}-body`}>{copy.body}</p>
        <p className="visually-hidden" id={`${ids}-where`}>{c.pointing.replace("{name}", copy.name)}</p>
        <div className="tour-actions">
          {last ? (
            <p className="tour-hint">{c.replayHint}</p>
          ) : (
            <button type="button" className="tour-skip" onClick={close}>{c.skip}</button>
          )}
          <button type="button" className="tour-next" ref={next} onClick={advance}>{last ? c.done : c.next}</button>
        </div>
      </div>
    </>,
    document.body,
  );
}
