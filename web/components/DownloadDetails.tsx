"use client";

import type { Dictionary } from "@/lib/i18n/dictionaries";
import { downloadProfile } from "@/lib/export/download";
import { useProfile } from "@/lib/profile/ProfileProvider";

/** Settings > Your data: the same Excel download as Your details, from the one shared profile. */
export function DownloadDetails({ t }: { t: Dictionary }) {
  const { profile, ready } = useProfile();
  return (
    <button className="btn secondary" type="button" disabled={!ready} onClick={() => downloadProfile(profile, t)}>
      {t.settings.downloadButton}
    </button>
  );
}
