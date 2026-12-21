"use client";

import { useState } from "react";

/** Copies text to the clipboard and says so for a moment. */
export function CopyButton({ text, label, doneLabel }: { text: string; label: string; doneLabel: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      window.setTimeout(() => setDone(false), 2000);
    } catch {
      // Clipboard blocked: nothing to copy to; the plan is still on screen.
    }
  };
  return (
    <button type="button" className="btn secondary" onClick={copy}>
      <span aria-live="polite" aria-atomic="true">{done ? doneLabel : label}</span>
    </button>
  );
}
