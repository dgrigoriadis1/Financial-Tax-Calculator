"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** How long the toast takes to fade out: the move token (globals.css), with room to spare if the animation never reports its end. */
export const TOAST_CLOSE_MS = 260;

/**
 * "Removed X. Undo": shows for 8 seconds after something is removed, so a slip costs nothing.
 * It slides up when it opens and fades down when it closes (transitions doc, row 17), with the
 * move token; Reduce motion makes both a plain fade. Undo acts at once; only the toast leaves slowly.
 */
export function UndoToast({ message, undoLabel, onUndo, onDone }: { message: string; undoLabel: string; onUndo: () => void; onDone: () => void }) {
  const [closing, setClosing] = useState(false);
  const finished = useRef(false);
  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    onDone();
  }, [onDone]);
  useEffect(() => {
    finished.current = false;
    setClosing(false);
    const id = window.setTimeout(() => setClosing(true), 8000);
    return () => window.clearTimeout(id);
  }, [message]);
  useEffect(() => {
    if (!closing) return;
    const id = window.setTimeout(finish, TOAST_CLOSE_MS);
    return () => window.clearTimeout(id);
  }, [closing, finish]);
  return (
    <div className="toast" role="status" aria-live="polite" data-state={closing ? "closing" : "open"} onAnimationEnd={() => closing && finish()}>
      <span>{message}</span>
      <button
        type="button"
        className="link-button"
        onClick={() => {
          onUndo();
          setClosing(true);
        }}
      >
        {undoLabel}
      </button>
    </div>
  );
}

/** State for one "Removed X. Undo" toast at a time. */
export function useUndo() {
  const [removed, setRemoved] = useState<{ name: string; undo: () => void } | null>(null);
  const done = useCallback(() => setRemoved(null), []);
  return { removed, offer: setRemoved, done };
}

/** Puts an item back at its old place in a list, unless it's already there again. */
export function reinsert<T>(now: T[], item: T, index: number): T[] {
  return now.includes(item) ? now : [...now.slice(0, index), item, ...now.slice(index)];
}
