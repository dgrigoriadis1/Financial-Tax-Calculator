"use client";

import { flyPath } from "./functions";

/** Where Home is on screen: the tab in the floating pill on phones, the Home link in the top menu on computers. */
const HOME_TARGETS = '.tab-pill [data-tab="home"], .site-nav a[href="/dashboard"]';

function visible(el: Element): boolean {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
}

/**
 * Row 6 of the Ten UI functions (docs/design/ui-details.md, backlog 38): Anna has no cart, so when someone adds or
 * pins a stack, a small copy of the button's shape shrinks toward the Home tab once, so they see where it went.
 * Only after a tap; with Reduce motion, or with no Home tab on screen, nothing moves.
 */
export function flyToHome(from: Element | null): void {
  if (!from || typeof window === "undefined" || typeof from.animate !== "function") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const target = [...document.querySelectorAll(HOME_TARGETS)].find(visible);
  if (!target) return;
  const a = from.getBoundingClientRect();
  const { dx, dy, scale } = flyPath(a, target.getBoundingClientRect());
  const ghost = document.createElement("span");
  ghost.className = "fly-home";
  ghost.setAttribute("aria-hidden", "true");
  Object.assign(ghost.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  document.body.append(ghost);
  const ms = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--dur-move")) || 200;
  const run = ghost.animate(
    [
      { transform: "translate(0, 0) scale(1)", opacity: 0.9 },
      { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0.2 },
    ],
    { duration: ms * 2, easing: "cubic-bezier(0.2, 0, 0, 1)" },
  );
  const done = () => ghost.remove();
  run.finished.then(done, done);
}
