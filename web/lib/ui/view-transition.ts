"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, type MouseEvent } from "react";
import { plainLinkTarget } from "./sheet";

/*
 * View transitions from the dashboard's stacks into their pages (docs/design/ui-details.md row 9, backlog 36): the
 * stack you opened grows into the page. Uses the browser's View Transitions API; where the browser lacks it, or
 * Reduce motion is on, the link is followed as usual and the page just changes.
 */

/** The longest the page change may take before the browser is told to finish the transition anyway. */
export const NAV_WAIT_MS = 2500;

type Doc = Pick<Document, "startViewTransition"> | { startViewTransition?: unknown };

/** Whether to run the grow: the browser has View Transitions and the person hasn't asked for less motion. */
export function viewTransitionsOn(doc: Doc, reduceMotion: boolean): boolean {
  return typeof doc.startViewTransition === "function" && !reduceMotion;
}

/**
 * The click handler for the stacks row (capture phase, so it runs before the link's own). On a plain click on a
 * link inside a stack it marks that stack, starts the transition, changes page, and lets the browser take the new
 * picture once the dashboard has given way to the new page. The stack carries `data-vt="from"` and the page's
 * `<main>` carries the same name once `html[data-vt="into"]` is set (see globals.css), so the card grows into it.
 */
export function useStackTransition() {
  const router = useRouter();
  const done = useRef<(() => void) | null>(null);

  // The dashboard leaving is the sign the new page is in place.
  useEffect(
    () => () => {
      done.current?.();
    },
    [],
  );

  return useCallback(
    (e: MouseEvent<HTMLElement>) => {
      const url = plainLinkTarget(e.nativeEvent, window.location.origin);
      if (!url) return;
      const stack = e.target instanceof Element ? e.target.closest<HTMLElement>(".stack") : null;
      const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!stack || url.pathname === window.location.pathname || !viewTransitionsOn(document, reduce)) return;
      e.preventDefault();
      const root = document.documentElement;
      stack.setAttribute("data-vt", "from");
      const to = `${url.pathname}${url.search}${url.hash}`;
      const transition = document.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            let timer: ReturnType<typeof setTimeout> | undefined;
            const finish = () => {
              if (!done.current) return;
              done.current = null;
              clearTimeout(timer);
              stack.removeAttribute("data-vt");
              root.setAttribute("data-vt", "into");
              resolve();
            };
            done.current = finish;
            const began = Date.now();
            // Rendering is paused during the change, so look with timers (not animation frames) for the new address.
            const look = () => {
              if (window.location.pathname === url.pathname || Date.now() - began > NAV_WAIT_MS) finish();
              else timer = setTimeout(look, 16);
            };
            router.push(to);
            look();
          }),
      );
      const tidy = () => {
        root.removeAttribute("data-vt");
        stack.removeAttribute("data-vt");
      };
      // A skipped transition rejects these; the page has still changed, so there's nothing to report.
      transition.ready.catch(() => {});
      transition.finished.then(tidy, tidy);
    },
    [router],
  );
}
