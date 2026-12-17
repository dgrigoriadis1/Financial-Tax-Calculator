"use client";

import { useEffect } from "react";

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
