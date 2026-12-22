"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { CopyButton } from "./CopyButton";
import { mailtoHref, shareMode } from "@/lib/ui/functions";
import type { Dictionary } from "@/lib/i18n/dictionaries";

/**
 * Row 8 of the Ten UI functions (docs/design/ui-details.md, backlog 38). On a phone, Share opens the phone's own
 * share sheet. On a computer the button opens in place into Copy (or Copy link) and Email; a copy (after 2 seconds), the close
 * button, Escape or a click elsewhere folds it back. Nothing is sent by Anna: Email opens the person's own mail app with the text filled in.
 */
export function ShareButton({ t, title, text, url }: { t: Dictionary; title: string; text?: string; url?: string }) {
  const u = t.ui;
  const [open, setOpen] = useState(false);
  const group = useRef<HTMLSpanElement>(null);
  const shareBtn = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!open) return;
    group.current?.querySelector("button")?.focus();
    // A click or tap anywhere else closes it (design hand-off step 16).
    const outside = (e: PointerEvent) => {
      if (e.target instanceof Node && !group.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.clearTimeout(timer.current);
    };
  }, [open]);

  const body = text ?? "";
  const start = async () => {
    const canShare = typeof navigator.share === "function";
    if (shareMode(canShare, window.matchMedia("(pointer: coarse)").matches) === "native") {
      try {
        await navigator.share({ title, text: body || undefined, url });
        return;
      } catch (e) {
        // Closing the phone's sheet isn't a failure; anything else falls back to the in-place options.
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    // Focus goes back to Share once it's on screen again.
    window.setTimeout(() => shareBtn.current?.focus(), 0);
  };

  if (!open) {
    return (
      <button ref={shareBtn} type="button" className="btn secondary btn-icon" onClick={start}>
        <Icon name="share" />
        {u.share}
      </button>
    );
  }
  return (
    <span ref={group} className="share-open" role="group" aria-label={u.share} onKeyDown={(e) => e.key === "Escape" && close()}>
      <CopyButton
        text={url ? (body ? `${body}\n${url}` : url) : body}
        label={url ? u.copyLink : u.copy}
        doneLabel={url ? u.copied : u.copiedText}
        // After a copy it reads "Link copied" for 2 seconds, then folds back to Share (design hand-off step 16).
        onCopied={() => {
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(close, 2000);
        }}
      />
      <a className="btn secondary btn-icon" href={mailtoHref(title, body, url)}>
        <Icon name="mail" />
        {u.email}
      </a>
      <button type="button" className="btn secondary btn-icon share-close" aria-label={u.closeShare} onClick={close}>
        <Icon name="close" />
      </button>
    </span>
  );
}
