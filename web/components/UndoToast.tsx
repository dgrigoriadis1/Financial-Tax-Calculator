"use client";

import { useCallback, useEffect, useState } from "react";

/** "Removed X. Undo": shows for 8 seconds after something is removed, so a slip costs nothing. */
export function UndoToast({ message, undoLabel, onUndo, onDone }: { message: string; undoLabel: string; onUndo: () => void; onDone: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(onDone, 8000);
    return () => window.clearTimeout(id);
  }, [message, onDone]);
  return (
    <div className="toast" role="status" aria-live="polite">
      <span>{message}</span>
      <button
        type="button"
        className="link-button"
        onClick={() => {
          onUndo();
          onDone();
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
