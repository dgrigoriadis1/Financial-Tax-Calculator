/**
 * Anna's one icon set (design system check 2, "one icon set"; docs/design/system.md). Every icon is a
 * line drawing on the same 24 by 24 grid, 1.75 stroke, round ends, in the text colour around it,
 * so icons never mix styles and no emoji or text arrows stand in for one. Icons are decoration
 * beside a label or inside a button that has an accessible name, so screen readers skip them.
 * Add a new icon here, drawn the same way, rather than anywhere else.
 */
const PATHS = {
  "arrow-left": "M19 12H5M11 6l-6 6 6 6",
  "arrow-right": "M5 12h14M13 6l6 6-6 6",
  "arrow-up": "M12 19V5M6 11l6-6 6 6",
  "arrow-down": "M12 5v14M6 13l6 6 6-6",
  grip: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  // Share and Email for the share button (Ten UI functions, row 8; backlog 38), on the same grid and stroke.
  share: "M12 15V4M8 8l4-4 4 4M5 12v7h14v-7",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  close: "M6 6l12 12M18 6L6 18",
  menu: "M4 7h16M4 12h16M4 17h16",
  check: "M5 12.5l4.5 4.5L19 7",
  copy: "M9 9h10v10H9zM5 15V5h10",
  eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  "eye-off": "M3 3l18 18M10.6 5.6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8M6.6 6.6C4 8.4 2.5 12 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2",
  "chevron-down": "M6 9l6 6 6-6",
  pin: "M9 4h6l-1 6 3 3v2H7v-2l3-3zM12 15v5",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  // The floating tab bar's five tabs (design hand-off step 6, Dec 22, 2026), drawn on the same grid and stroke.
  home: "M4 10.5L12 4l8 6.5M6 9v11h12V9M10 20v-5.5h4V20",
  wallet: "M4 7.5A1.5 1.5 0 0 1 5.5 6H18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 8l12-4v2M16.5 13h.01",
  "check-circle": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 12.5l2.5 2.5 4.5-5",
  // The Tools icon's four squares have rounded corners (rx 1.5, as on the canvas; design check of PR 187, Dec 22).
  grid: "M6 4.5h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 4.5 9v-3A1.5 1.5 0 0 1 6 4.5zM15 4.5h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 13.5 9v-3A1.5 1.5 0 0 1 15 4.5zM6 13.5h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 4.5 18v-3A1.5 1.5 0 0 1 6 13.5zM15 13.5h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 13.5 18v-3A1.5 1.5 0 0 1 15 13.5z",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5a7.5 7.5 0 0 1 15 0",
} as const;

export type IconName = keyof typeof PATHS;
export const ICON_NAMES = Object.keys(PATHS) as IconName[];

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      className={className ? `icon ${className}` : "icon"}
      data-icon={name}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/**
 * Two icons in one spot, one shown at a time (transitions doc, row 6: hide amounts eye, copy to
 * check, expand to collapse). The swap cross-fades with the press token; with Reduce motion it is
 * instant. `on` picks the second icon.
 */
export function IconSwap({ off, on, active }: { off: IconName; on: IconName; active: boolean }) {
  return (
    <span className="icon-swap" data-active={active ? "true" : "false"} aria-hidden="true">
      <Icon name={off} className="icon-off" />
      <Icon name={on} className="icon-on" />
    </span>
  );
}
