"use client";

import { useEffect, useState, useTransition } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { dropFeedbackDraft } from "@/lib/feedback/draft";
import { dropDraft } from "@/lib/household/draft";
import { PROFILE_STORAGE_KEY } from "@/lib/profile/schema";
import { settle } from "@/lib/ui/safe";
import { deleteMyAccount } from "./actions";

/**
 * Deletes the account and everything in it. Like every removal in Anna, it
 * waits 6 seconds with an Undo instead of an "Are you sure?" box (design
 * direction, Dec 19); after that it can't be brought back.
 */
export function DeleteAccount({ t }: { t: Dictionary }) {
  const a = t.account;
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!waiting) return;
    const id = window.setTimeout(() => {
      setWaiting(false);
      start(async () => {
        const ok = await settle(deleteMyAccount, false);
        if (!ok) return setFailed(true);
        try {
          window.localStorage.removeItem(PROFILE_STORAGE_KEY);
        } catch {
          // Storage blocked: nothing kept here to remove.
        }
        // The shared budget's unsaved changes and a half-written feedback message go too: the account is gone.
        dropDraft();
        dropFeedbackDraft();
        window.location.assign("/");
      });
    }, 6000);
    return () => window.clearTimeout(id);
  }, [waiting]);

  return (
    <section aria-labelledby="delete-heading">
      <h2 id="delete-heading">{a.deleteHeading}</h2>
      <p>{a.deleteBody}</p>
      <button type="button" className="btn secondary" disabled={waiting || pending} onClick={() => { setFailed(false); setWaiting(true); }}>
        {a.deleteButton}
      </button>
      {failed && <p className="error" role="alert">{a.deleteFailed}</p>}
      {waiting && (
        <div className="toast" role="status" aria-live="polite">
          <span>{a.deleting}</span>
          <button type="button" className="link-button" onClick={() => setWaiting(false)}>
            {t.budget.undo}
          </button>
        </div>
      )}
    </section>
  );
}
