"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { IconSwap } from "./Icon";

/**
 * On phones the site navigation folds behind a Menu button; on wider screens
 * the CSS keeps the list visible and hides the button. The menu closes after
 * moving to another page and when Escape is pressed. The list grows from the
 * button that opened it and the menu lines turn into a close mark (transitions
 * doc, rows 6 and 16); with Reduce motion it simply appears.
 */
export function NavToggle({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // Close the menu after moving to another page.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <nav aria-label={label} className={open ? "site-nav open" : "site-nav"}>
      <button
        type="button"
        className="nav-toggle"
        aria-expanded={open}
        aria-controls="site-nav-list"
        onClick={() => setOpen((v) => !v)}
      >
        <IconSwap off="menu" on="close" active={open} />
        {label}
      </button>
      {children}
    </nav>
  );
}
