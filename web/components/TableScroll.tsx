import type { ReactNode } from "react";

/**
 * Holds a table that may be wider than a phone. The table scrolls sideways
 * inside this box, never the page (layout rules, Dec 19). It can take focus,
 * so keyboard users can scroll it with the arrow keys, and its label tells
 * screen readers what it holds.
 */
export function TableScroll({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="table-scroll" role="region" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}
