"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, type TouchEvent } from "react";

/*
 * Sheets and menus that behave like a phone's (docs/design/ui-details.md, backlog 36, from Dimitri's Dec 22, 2026
 * reel "20 UI tips"): the back gesture closes an open sheet before it leaves the page (row 12, predictive back),
 * and a downward swipe closes a bottom sheet (row 10). Used by the page search, the Tools list above the pill,
 * the phone menu and the add-a-stack menu. No package: the History API and touch events.
 */

/** How far a finger must pull a sheet down before letting go closes it. */
export const SWIPE_CLOSE_PX = 64;
/** A quick flick closes it sooner: at least this far, this fast (px per ms). */
export const SWIPE_FLICK_PX = 24;
export const SWIPE_FLICK_SPEED = 0.5;

/** Whether letting go after pulling a sheet `dy` px down in `ms` milliseconds closes it. */
export function swipeShouldClose(dy: number, ms: number): boolean {
  if (dy >= SWIPE_CLOSE_PX) return true;
  return dy >= SWIPE_FLICK_PX && ms > 0 && dy / ms >= SWIPE_FLICK_SPEED;
}

/** How far the sheet follows the finger: down only, never up. */
export const dragOffset = (dy: number) => (dy > 0 ? Math.round(dy) : 0);

/** A swipe only closes the sheet when what's under the finger is scrolled to its top; otherwise it scrolls. */
export function atScrollTop(target: EventTarget | null, sheet: Element): boolean {
  for (let el = target instanceof Element ? target : null; el; el = el.parentElement) {
    if (el.scrollTop > 0) return false;
    if (el === sheet) return true;
  }
  return true;
}

/**
 * The page address a click goes to, when it's a plain click on a link to a page of this site (no new tab, no
 * download, no modifier keys). Anything else, including a link to another site, gives null.
 */
export function plainLinkTarget(e: MouseEvent, origin: string): URL | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
  if (!a || a.hasAttribute("download")) return null;
  const target = a.getAttribute("target");
  if (target && target !== "_self") return null;
  let url: URL;
  try {
    url = new URL(a.getAttribute("href")!, origin);
  } catch {
    return null;
  }
  return url.origin === origin ? url : null;
}

const pathOf = (url: URL) => `${url.pathname}${url.search}${url.hash}`;

/*
 * Every open sheet shares one history entry (the search opened from inside the phone menu, say), so the history
 * always looks as it would without sheets. Back closes the sheet opened last; if another is still open, the entry
 * goes back on for it.
 */
type Router = ReturnType<typeof useRouter>;
const openSheets = new Map<string, { close: () => void; router: Router }>();
const MARK = "annaSheet";
let onEntry = false;
let leaving = false;
let pendingBack: ReturnType<typeof setTimeout> | undefined;

const isOurs = () => (window.history.state as Record<string, unknown> | null)?.[MARK] === true;

function onPop() {
  onEntry = false;
  const last = [...openSheets.values()].pop();
  if (openSheets.size > 1) {
    window.history.pushState({ [MARK]: true }, "");
    onEntry = true;
  }
  last?.close();
}

function onLinkClick(e: MouseEvent) {
  const url = plainLinkTarget(e, window.location.origin);
  if (!url || !onEntry || openSheets.size === 0) return;
  // Following a link replaces the sheet's entry, so Back from the new page comes straight back here.
  e.preventDefault();
  leaving = true;
  const sheets = [...openSheets.values()];
  sheets[0].router.replace(pathOf(url));
  for (const s of sheets) s.close();
}

function addSheet(key: string, close: () => void, router: Router) {
  if (pendingBack !== undefined) {
    clearTimeout(pendingBack);
    pendingBack = undefined;
  }
  if (openSheets.size === 0) {
    window.addEventListener("popstate", onPop);
    window.addEventListener("click", onLinkClick, true);
  }
  openSheets.set(key, { close, router });
  if (!onEntry) {
    window.history.pushState({ [MARK]: true }, "");
    onEntry = true;
    leaving = false;
  }
}

function removeSheet(key: string) {
  if (!openSheets.delete(key) || openSheets.size > 0) return;
  window.removeEventListener("popstate", onPop);
  window.removeEventListener("click", onLinkClick, true);
  // Wait a moment: React's development double run closes and opens again at once, and keeps the entry.
  pendingBack = setTimeout(() => {
    pendingBack = undefined;
    if (openSheets.size > 0 || !onEntry) return;
    onEntry = false;
    if (leaving) {
      leaving = false;
      return;
    }
    // Only step back off our own entry: after a page change the entry under us is the new page's.
    if (isOurs()) window.history.back();
  }, 0);
}

/**
 * Back closes the sheet first (row 12). Opening adds one history entry for the sheet, on the same address, so the
 * phone's back gesture or the browser's Back button lands on it and closes the sheet instead of leaving the page.
 * Closing it any other way (close button, Escape, a tap outside) takes that entry back off, so Back still leaves
 * the page next time. A link followed while it's open replaces the entry, so the history stays the same as
 * without the sheet.
 */
export function useBackClose(open: boolean, close: () => void): void {
  const router = useRouter();
  const key = useId();
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });

  useEffect(() => {
    if (!open) return;
    addSheet(key, () => closeRef.current(), router);
    return () => removeSheet(key);
  }, [open, key, router]);
}

/**
 * Swipe down to close (row 10): the sheet follows the finger down and closes when let go far or fast enough, or
 * settles back. Touch only; the close button, Escape and a tap outside still work. Spread the returned handlers on
 * the sheet's element; its CSS moves it by `--sheet-drag` and turns its transition off while `data-dragging` is set.
 */
export function useSwipeDown(close: () => void) {
  const start = useRef<{ y: number; t: number } | null>(null);
  const dy = useRef(0);

  const reset = (el: HTMLElement) => {
    el.style.removeProperty("--sheet-drag");
    el.removeAttribute("data-dragging");
    start.current = null;
    dy.current = 0;
  };

  const onTouchStart = useCallback((e: TouchEvent<HTMLElement>) => {
    if (e.touches.length !== 1 || !atScrollTop(e.target, e.currentTarget)) {
      start.current = null;
      return;
    }
    start.current = { y: e.touches[0].clientY, t: e.timeStamp };
    dy.current = 0;
  }, []);

  const onTouchMove = useCallback((e: TouchEvent<HTMLElement>) => {
    if (!start.current || e.touches.length !== 1) return;
    dy.current = e.touches[0].clientY - start.current.y;
    const off = dragOffset(dy.current);
    const el = e.currentTarget;
    if (off > 0) {
      el.setAttribute("data-dragging", "true");
      el.style.setProperty("--sheet-drag", `${off}px`);
    } else {
      el.style.removeProperty("--sheet-drag");
    }
  }, []);

  const onTouchEnd = useCallback(
    (e: TouchEvent<HTMLElement>) => {
      if (!start.current) return;
      const shut = swipeShouldClose(dy.current, e.timeStamp - start.current.t);
      reset(e.currentTarget);
      if (shut) close();
    },
    [close],
  );

  const onTouchCancel = useCallback((e: TouchEvent<HTMLElement>) => reset(e.currentTarget), []);

  return { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel };
}
