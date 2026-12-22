"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { freshnessLine } from "@/lib/profile/optimistic";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { humanDate } from "@/lib/ui/dates";

/** How long "Updated just now" stays before it goes (docs/design/speed.md tip 3). */
export const UPDATED_NOTE_MS = 4000;

/**
 * Says so when a change couldn't be saved to the signed-in account (offline, the service asleep
 * or erroring, sign-in expired): the change is kept on this device and saved again by itself,
 * with a Retry button (docs/RESILIENCE.md cases 1, 4 and 7). When the sign-in ended, it asks to sign
 * in again instead; once they do, the change kept on this device is saved (ProfileProvider). When
 * only taps (stacks, settings) were waiting, they are put back as they were and Retry applies them
 * again (docs/design/speed.md tip 2). Shown once, in the layout, above every page.
 *
 * Below it, a small note that sits over the page, so nothing moves (docs/design/speed.md tip 3):
 * "Updated just now" for a few seconds when the account's figures replaced last time's, and
 * "Last updated <day>" while the account can't be read, so old figures never pass for fresh ones.
 */
export function SyncNotice({ t, locale }: { t: Dictionary; locale: Locale }) {
  const { syncState, retrySync, freshness, checkedAt, signedIn } = useProfile();
  const line = freshnessLine(freshness, signedIn, checkedAt);
  const [updatedGone, setUpdatedGone] = useState(false);
  const updated = line?.kind === "updated";
  useEffect(() => {
    if (!updated) return;
    const id = window.setTimeout(() => setUpdatedGone(true), UPDATED_NOTE_MS);
    return () => window.clearTimeout(id);
  }, [updated]);

  let note: string | null = null;
  if (line?.kind === "updated" && !updatedGone) note = t.sync.updatedNow;
  if (line?.kind === "lastUpdated") note = t.sync.lastUpdated.split("{date}").join(humanDate(line.at, locale, { inSentence: true }));
  if (line?.kind === "deviceOnly") note = t.sync.deviceOnly;

  return (
    <div role="status">
      {syncState === "signedOut" && (
        <p className="notice sync-notice">
          <span>{t.sync.signedOut}</span>
          <Link className="btn btn-small" href="/sign-in">{t.sync.signInAgain}</Link>
        </p>
      )}
      {(syncState === "failed" || syncState === "rolledBack") && (
        <p className="notice sync-notice" data-state={syncState}>
          <span>{syncState === "rolledBack" ? t.sync.rolledBack : t.sync.failed}</span>
          <button type="button" className="btn btn-small" onClick={retrySync}>{t.sync.retry}</button>
        </p>
      )}
      {note && <p className="fresh-note" data-fresh={line?.kind}>{note}</p>}
    </div>
  );
}
