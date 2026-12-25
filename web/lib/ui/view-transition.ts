"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, type MouseEvent } from "react";
import { plainLinkTarget } from "./sheet";

/*
 * View transitions from the dashboard's stacks into their pages (docs/design/ui-details.md row 9, backlog 36): the
 * stack you opened grows into the page, and going back to Home (the browser's Back or a link to Home) shrinks the
 * page back into that stack (design step 22, 240 ms). Uses the browser's View Transitions API; where the browser
 * lacks it, or Reduce motion is on, the link is followed as usual and the page just changes.
 */

/** Home, where the stacks live. */
export const HOME_PATH = "/dashboard";
/** Which stack was opened and the page it opened, for the way back (this tab only). */
export const OPENED_KEY = "anna-stack-opened";

export type Opened = { stack: string; path: string };

/** Reads what `rememberOpened` kept; anything unexpected reads as nothing. */
export function readOpened(raw: string | null): Opened | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (!v || typeof v !== "object") return null;
    const { stack, path } = v as Record<string, unknown>;
    if (typeof stack !== "string" || !/^[a-z0-9-]{1,40}$/i.test(stack)) return null;
    if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") || path === HOME_PATH) return null;
    return { stack, path };
  } catch {
    return null;
  }
}

/** Whether moving from `from` to `to` is the way back from a page opened from a stack, so it should shrink. */
export function shrinksBack(opened: Opened | null, from: string, to: string): opened is Opened {
  return opened !== null && to === HOME_PATH && from === opened.path;
}

/** Whether to forget the opened stack once the person is on `path`: anywhere but that page and Home. */
export function forgetsOpened(opened: Opened | null, path: string): boolean {
  return opened !== null && path !== opened.path && path !== HOME_PATH;
}

function load(): Opened | null {
  try {
    return readOpened(window.sessionStorage.getItem(OPENED_KEY));
  } catch {
    return null;
  }
}

function keep(opened: Opened | null) {
  try {
    if (opened) window.sessionStorage.setItem(OPENED_KEY, JSON.stringify(opened));
    else window.sessionStorage.removeItem(OPENED_KEY);
  } catch {
    // Private browsing can refuse storage; the way back then just changes page.
  }
}

const reduceMotion = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
      if (!stack || url.pathname === window.location.pathname || !viewTransitionsOn(document, reduceMotion())) return;
      e.preventDefault();
      const id = stack.getAttribute("data-stack");
      if (id && url.pathname !== HOME_PATH) keep({ stack: id, path: url.pathname });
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

/**
 * The way back (design step 22): leaving the page a stack opened for Home shrinks the page's main area back into
 * that stack in 240 ms. Mounted once in the layout.
 *
 * - A plain click on a link to Home (the Home tab, a Back or Dashboard link) starts the transition and then moves.
 * - The browser's Back: the App Router changes the page as soon as it hears `popstate`, before the browser has
 *   taken its picture of the old page. So this listener (capture phase, so it hears it first) holds that one event
 *   back, starts the transition, and hands the same event on to the router once the old picture is taken. If the
 *   person moves again meanwhile, the held event is dropped and the router handles the newer one as usual; if Home
 *   still hasn't appeared after NAV_WAIT_MS, the router is told to go to Home.
 * The page's main area carries the name `anna-stack` on the way out (`html[data-vt="into"]`) and the stack carries
 * it on arrival (`data-vt="from"`), the same pair the way in uses, so the browser moves one into the other.
 */
export function useStackReturn() {
  const router = useRouter();
  const pathname = usePathname();
  const path = useRef(pathname);
  const busy = useRef(false);

  useEffect(() => {
    path.current = pathname;
    if (forgetsOpened(load(), pathname)) keep(null);
  }, [pathname]);

  useEffect(() => {
    let replaying = false;

    const shrink = (opened: Opened, go: () => void) => {
      const root = document.documentElement;
      busy.current = true;
      root.setAttribute("data-vt", "into");
      const transition = document.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            let timer: ReturnType<typeof setTimeout> | undefined;
            const began = Date.now();
            const finish = (stack: Element | null) => {
              clearTimeout(timer);
              root.removeAttribute("data-vt");
              stack?.setAttribute("data-vt", "from");
              resolve();
            };
            // Rendering is paused during the change, so look with timers (not animation frames) for the stack.
            const look = () => {
              const stack = path.current === HOME_PATH ? document.querySelector(`.stack[data-stack="${opened.stack}"]`) : null;
              if (stack || Date.now() - began > NAV_WAIT_MS) finish(stack);
              else timer = setTimeout(look, 16);
            };
            go();
            look();
          }),
      );
      const tidy = () => {
        busy.current = false;
        root.removeAttribute("data-vt");
        document.querySelectorAll('.stack[data-vt="from"]').forEach((el) => el.removeAttribute("data-vt"));
      };
      transition.ready.catch(() => {});
      transition.finished.then(tidy, tidy);
    };

    const onClick = (e: globalThis.MouseEvent) => {
      if (busy.current) return;
      const url = plainLinkTarget(e, window.location.origin);
      const opened = load();
      if (!url || !shrinksBack(opened, path.current, url.pathname) || !viewTransitionsOn(document, reduceMotion())) return;
      e.preventDefault();
      shrink(opened, () => router.push(`${url.pathname}${url.search}${url.hash}`));
    };

    const onPop = (e: PopStateEvent) => {
      if (replaying || busy.current) return;
      const opened = load();
      const state: unknown = e.state;
      const fromRouter = Boolean(state && typeof state === "object" && (state as { __NA?: unknown }).__NA);
      if (!fromRouter || !shrinksBack(opened, path.current, window.location.pathname) || !viewTransitionsOn(document, reduceMotion())) return;
      e.stopImmediatePropagation();
      const href = window.location.href;
      shrink(opened, () => {
        if (window.location.href !== href) return;
        replaying = true;
        try {
          window.dispatchEvent(new PopStateEvent("popstate", { state }));
        } finally {
          replaying = false;
        }
      });
      // Safety net: if Home never showed, ask the router for it (the address already reads Home).
      setTimeout(() => {
        if (window.location.href === href && path.current !== HOME_PATH) router.replace(`${HOME_PATH}${window.location.search}${window.location.hash}`);
      }, NAV_WAIT_MS + 100);
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop, true);
    };
  }, [router]);
}
