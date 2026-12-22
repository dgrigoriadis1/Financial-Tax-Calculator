"use client";

import { Icon } from "./Icon";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useBackClose, useSwipeDown } from "@/lib/ui/sheet";
import { usePageBehind } from "@/lib/ui/depth";

export interface SearchPage {
  href: string;
  label: string;
}

/** Apple devices name the key ⌘; everything else Ctrl (docs/design/ui-details.md row 4). */
export function isApple(platform: string, userAgent: string): boolean {
  return /Mac|iPhone|iPad|iPod/i.test(platform) || /Mac OS X|iPhone|iPad|iPod/i.test(userAgent);
}

const noSubscribe = () => () => {};
type Nav = Navigator & { userAgentData?: { platform?: string } };
const appleNow = () => {
  const nav = navigator as Nav;
  return isApple(nav.userAgentData?.platform ?? nav.platform ?? "", nav.userAgent);
};

/**
 * Jump to any page: a button in the header, or Ctrl+K / Cmd+K anywhere. On computers the button shows its
 * shortcut in a small key label (⌘K on Apple devices, Ctrl K elsewhere; hidden on touch screens, row 4). The
 * dialog closes with Back (row 12) and, on phones, a downward swipe (row 10).
 */
export function PageSearch({
  pages,
  label,
  placeholder,
  empty,
  close,
  shortcut,
}: {
  pages: SearchPage[];
  label: string;
  placeholder: string;
  empty: string;
  close: string;
  shortcut: { apple: string; other: string };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  // Known only in the browser, so the first paint (and the server's) shows no key label.
  const apple = useSyncExternalStore(noSubscribe, appleNow, () => null);
  const show = () => {
    setQ("");
    if (!dialog.current?.open) dialog.current?.showModal();
    setOpen(true);
  };
  const hide = useCallback(() => dialog.current?.close(), []);
  useBackClose(open, hide);
  usePageBehind(open);
  const swipe = useSwipeDown(hide);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const needle = q.trim().toLocaleLowerCase();
  const found = needle ? pages.filter((p) => p.label.toLocaleLowerCase().includes(needle)) : pages;
  const key = apple === null ? null : apple ? shortcut.apple : shortcut.other;
  return (
    <>
      <button
        type="button"
        className="link-button with-icon tap-area"
        onClick={show}
        aria-haspopup="dialog"
        aria-keyshortcuts={apple === null ? undefined : apple ? "Meta+K" : "Control+K"}
      >
        <Icon name="search" />
        {label}
        {key && <kbd className="key-hint" aria-hidden="true">{key}</kbd>}
      </button>
      <dialog ref={dialog} className="page-search" aria-label={label} onClose={() => setOpen(false)} {...swipe}>
        <input type="search" aria-label={label} placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
        {found.length === 0 ? (
          <p className="muted">{empty}</p>
        ) : (
          <ul className="list">
            {found.map((p) => (
              <li key={p.href}>
                <Link href={p.href} onClick={hide}>{p.label}</Link>
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="btn secondary" onClick={hide}>{close}</button>
      </dialog>
    </>
  );
}
