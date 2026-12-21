"use client";

import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";

/**
 * Says so when a change couldn't be saved to the signed-in account (offline, the service asleep
 * or erroring, sign-in expired): the change is kept on this device and saved again by itself,
 * with a Retry button (docs/RESILIENCE.md cases 1, 4 and 7). Shown once, in the layout, above
 * every page.
 */
export function SyncNotice({ t }: { t: Dictionary }) {
  const { syncState, retrySync } = useProfile();
  return (
    <div role="status">
      {syncState === "failed" && (
        <p className="notice sync-notice">
          <span>{t.sync.failed}</span>
          <button type="button" className="btn btn-small" onClick={retrySync}>{t.sync.retry}</button>
        </p>
      )}
    </div>
  );
}
