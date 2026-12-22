"use client";

import { useEffect } from "react";

/** Set on <html> while a sheet is open; globals.css scales the page back and dims it. */
export const SHEET_OPEN_ATTR = "data-sheet-open";
let open = 0;

/**
 * Row 7 of the Ten UI functions (docs/design/ui-details.md, backlog 38): when a sheet opens (the Tools list above the
 * pill, the page search), the page behind it scales down slightly and dims, for depth. It scales about the middle
 * of what's on screen, so nothing jumps. Reduce motion: dim only (globals.css). Not under the quick tour, whose
 * ring has to sit exactly on the part of the page it shows.
 */
export function usePageBehind(isOpen: boolean): void {
  useEffect(() => {
    if (!isOpen) return;
    const root = document.documentElement;
    const main = document.getElementById("main");
    if (main) root.style.setProperty("--behind-y", `${Math.round(window.innerHeight / 2 - main.getBoundingClientRect().top)}px`);
    open += 1;
    root.setAttribute(SHEET_OPEN_ATTR, "");
    return () => {
      open = Math.max(0, open - 1);
      if (open === 0) root.removeAttribute(SHEET_OPEN_ATTR);
    };
  }, [isOpen]);
}
