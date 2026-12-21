import type { ReactNode } from "react";

/**
 * Holds a table so it fits the screen. Dimitri's layout rule (Dec 19, 2026)
 * is no sideways scrolling anywhere, a table's own box included, so the
 * table takes the box's width and long cells wrap. The label tells screen
 * readers what it holds.
 */
export function TableScroll({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="table-fit" role="region" aria-label={label}>
      {children}
    </div>
  );
}
