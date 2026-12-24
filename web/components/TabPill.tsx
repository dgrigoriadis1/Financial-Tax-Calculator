"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "./Icon";
import { useBackClose, useSwipeDown } from "@/lib/ui/sheet";
import { usePageBehind } from "@/lib/ui/depth";
import { PILL_INPUT_WINDOW, PILL_TUCK_AFTER, nextTucked } from "@/lib/ui/motion";

export type TabId = "home" | "budget" | "check" | "tools" | "profile";
export const TAB_IDS: readonly TabId[] = ["home", "budget", "check", "tools", "profile"];

const ICONS: Record<TabId, IconName> = { home: "home", budget: "wallet", check: "check-circle", tools: "grid", profile: "person" };
const HREFS: Record<Exclude<TabId, "tools">, string> = { home: "/dashboard", budget: "/budget", check: "/check", profile: "/profile" };

/** Which tab a page belongs to, or null for a page none of them covers (sign-in, the FAQ). */
export function tabFor(pathname: string): TabId | null {
  const under = (base: string) => pathname === base || pathname.startsWith(`${base}/`);
  if (pathname === "/" || under("/dashboard")) return "home";
  if (under("/budget")) return "budget";
  if (under("/check")) return "check";
  if (under("/tools") || under("/net-worth")) return "tools";
  if (under("/profile") || under("/settings") || under("/account")) return "profile";
  return null;
}

/**
 * Pages with no tab bar (design check of PR 187, Dec 22, 2026): setup (/start), sign-in (/sign-in and the
 * sign-in link's landing, /auth), and joining someone's shared budget from an invite (/budget/shared/join),
 * with every page under them. Each is one focused flow with its own button to go on, and a tab bar invites
 * people to leave halfway. The pill shows again from the first page after.
 */
const SCROLL_KEYS = new Set(["PageDown", "PageUp", "ArrowDown", "ArrowUp", " ", "End", "Home"]);

const NO_PILL = ["/start", "/sign-in", "/auth", "/budget/shared/join"];
export function pillHidden(pathname: string): boolean {
  return NO_PILL.some((base) => pathname === base || pathname.startsWith(`${base}/`));
}

/**
 * The floating tab bar on phones (Dimitri, Dec 22, 2026: "This floating pill idea is pretty cool. It's not
 * connected to the bottom of the screen. This is obviously only for phones"; design hand-off step 6). A white
 * glass pill, 24 px above the bottom and 20 px from each side, with five icon-only tabs: Home, Budget, Money
 * check, Tools and Profile. The tab you're on sits in an ink circle that slides to the next tab when you change;
 * with Reduce motion it jumps. There's no tools hub page, so Tools opens the list of tools just above the pill.
 * Computers keep the top menu: the CSS shows the pill up to 820 px wide, where the top menu folds, and on every
 * touch screen (lib/ui/layout.ts, MEDIA.pill). On an iPad held sideways (1024 px and wider with touch) it sits
 * centred, 420 px wide (design hand-off step 10); a mouse and keyboard at any width over 820 px get no pill.
 * The Tools list closes with Back and with a downward swipe, and reverses mid-move (docs/design/ui-details.md,
 * rows 10 to 12, backlog 36).
 */
export function TabPill({ labels, tools }: { labels: Record<TabId | "label" | "toolsList", string>; tools: { href: string; label: string }[] }) {
  const pathname = usePathname();
  const active = tabFor(pathname);
  const [open, setOpen] = useState(false);
  const toolsButton = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  // Close the tools list after moving to another page.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  const shut = useCallback(() => setOpen(false), []);
  useBackClose(open, shut);
  usePageBehind(open);
  const swipe = useSwipeDown(shut);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toolsButton.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      // A link outside (another tab) closes the list as it goes to its page, so leave that to the link's tap.
      if (target instanceof Element && target.closest("a[href]")) return;
      if (!sheet.current?.contains(target) && !toolsButton.current?.contains(target)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  // Design step 19: a scroll down tucks the pill below the screen and a scroll up brings it back. Only the
  // person's own scrolling counts (wheel, touch or a key just before), never a page jumping to a link or a
  // field; it stays while the tools list is open or the pill has focus, and never tucks with Reduce motion.
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let last = window.scrollY;
    let input = 0;
    const mark = () => {
      input = Date.now();
    };
    // Keys that scroll the page; Tab moving focus to a field further down is not a scroll of the person's own.
    const markKey = (e: KeyboardEvent) => {
      if (SCROLL_KEYS.has(e.key) && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement)) mark();
    };
    const onScroll = () => {
      const y = window.scrollY;
      const own = Date.now() - input < PILL_INPUT_WINDOW;
      if (still.matches) setTucked(false);
      else if (own) setTucked((t) => nextTucked(t, last, y));
      else if (y < last || y <= PILL_TUCK_AFTER) setTucked(false);
      last = y;
    };
    window.addEventListener("wheel", mark, { passive: true });
    window.addEventListener("touchmove", mark, { passive: true });
    window.addEventListener("keydown", markKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", mark);
      window.removeEventListener("touchmove", mark);
      window.removeEventListener("keydown", markKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  const [lastTuckPath, setLastTuckPath] = useState(pathname);
  if (pathname !== lastTuckPath) {
    setLastTuckPath(pathname);
    setTucked(false);
  }

  if (pillHidden(pathname)) return null;
  const index = active ? TAB_IDS.indexOf(active) : -1;
  return (
    <nav className={`tab-pill${tucked && !open ? " tucked" : ""}`} aria-label={labels.label} onFocus={() => setTucked(false)}>
      <div className="tab-pill-sheet" id="tab-pill-tools" ref={sheet} hidden={!open} {...swipe}>
        <p className="tab-pill-sheet-title" id="tab-pill-tools-title">{labels.toolsList}</p>
        <ul aria-labelledby="tab-pill-tools-title">
          {tools.map((tool) => (
            <li key={tool.href}>
              <Link href={tool.href} aria-current={pathname === tool.href ? "page" : undefined}>{tool.label}</Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="tab-pill-bar" data-active={index >= 0 ? String(index) : "none"}>
        <span className="tab-pill-ink" aria-hidden="true"><span /></span>
        <ul className="tab-pill-track">
          {TAB_IDS.map((id) => {
            const on = active === id;
            const content = <Icon name={ICONS[id]} />;
            return (
              <li key={id} className="tab-pill-item">
                {id === "tools" ? (
                  <button
                    ref={toolsButton}
                    type="button"
                    className="tab-pill-tab"
                    data-tab={id}
                    aria-label={labels.tools}
                    aria-current={on ? "page" : undefined}
                    aria-expanded={open}
                    aria-controls="tab-pill-tools"
                    onClick={() => setOpen((v) => !v)}
                  >
                    {content}
                  </button>
                ) : (
                  <Link href={HREFS[id]} className="tab-pill-tab" data-tab={id} aria-label={labels[id]} aria-current={on ? "page" : undefined}>
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
