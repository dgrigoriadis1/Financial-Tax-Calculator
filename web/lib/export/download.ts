import type { Dictionary } from "../i18n/dictionaries";
import type { Profile } from "../profile/schema";
import { profileSheets } from "./profile";
import { buildXlsx } from "./xlsx";

/**
 * Saves the person's details as an Excel file, made in this browser (nothing is sent anywhere).
 * Used by Your details and by Settings > Your data, so both download the same file.
 */
export function downloadProfile(profile: Profile, t: Dictionary): void {
  const bytes = buildXlsx(profileSheets(profile, t));
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${t.exportData.file}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
