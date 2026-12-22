"use client";

import { useEffect, useRef, useState } from "react";
import { IconSwap } from "./Icon";
import { StateLabel } from "./StateLabel";

/** Copies text to the clipboard and says so for a moment: the copy icon turns into a check and "Copy" into "Copied". */
export function CopyButton({ text, label, doneLabel, onCopied }: { text: string; label: string; doneLabel: string; onCopied?: () => void }) {
  const [done, setDone] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      onCopied?.();
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setDone(false), 2000);
    } catch {
      // Clipboard blocked: nothing to copy to; the plan is still on screen.
    }
  };
  return (
    <button type="button" className="btn secondary btn-icon" onClick={copy} data-state={done ? "done" : "idle"}>
      <IconSwap off="copy" on="check" active={done} />
      <StateLabel state={done ? "done" : "idle"} idle={label} done={doneLabel} check={false} />
    </button>
  );
}
