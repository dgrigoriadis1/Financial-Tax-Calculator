"use client";

import { Icon } from "./Icon";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export interface SearchPage {
  href: string;
  label: string;
}

/** Jump to any page: a button in the header, or Ctrl+K / Cmd+K anywhere. */
export function PageSearch({ pages, label, placeholder, empty, close }: { pages: SearchPage[]; label: string; placeholder: string; empty: string; close: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState("");
  const open = () => {
    setQ("");
    dialog.current?.showModal();
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const needle = q.trim().toLocaleLowerCase();
  const found = needle ? pages.filter((p) => p.label.toLocaleLowerCase().includes(needle)) : pages;
  return (
    <>
      <button type="button" className="link-button with-icon" onClick={open} aria-haspopup="dialog">
        <Icon name="search" />
        {label}
      </button>
      <dialog ref={dialog} className="page-search" aria-label={label}>
        <input type="search" aria-label={label} placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
        {found.length === 0 ? (
          <p className="muted">{empty}</p>
        ) : (
          <ul className="list">
            {found.map((p) => (
              <li key={p.href}>
                <Link href={p.href} onClick={() => dialog.current?.close()}>{p.label}</Link>
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="btn secondary" onClick={() => dialog.current?.close()}>{close}</button>
      </dialog>
    </>
  );
}
