/**
 * The shared budget's unsaved changes, kept on this device until they're saved (docs/RESILIENCE.md
 * cases 7, 12 and 14). The shared budget is saved with a Save button, not as you type, so without
 * this a closed tab, a phone that locked or a sign-in that ended lost every change since the last
 * Save. Only one draft is kept, for one shared budget; it's dropped once saved, discarded, or when
 * the person leaves or loses access. Nothing here is sent anywhere.
 */
import { parseShared, type SharedData } from "./schema";

export const SHARED_DRAFT_KEY = "anna_shared_draft";

export interface SharedDraft {
  householdId: string;
  /** The shared budget's saved time when the changes started, so a save still catches a newer one. */
  seen: string;
  data: SharedData;
}

const ID = /^[0-9a-f-]{36}$/i;

/** Reads a stored draft; anything malformed, or for another shared budget, counts as none. */
export function parseDraft(raw: string | null, householdId: string): SharedDraft | null {
  if (!raw || !ID.test(householdId)) return null;
  try {
    const d = JSON.parse(raw) as Partial<SharedDraft>;
    if (d.householdId !== householdId || typeof d.seen !== "string" || d.seen.length > 64) return null;
    return { householdId, seen: d.seen, data: parseShared(d.data) };
  } catch {
    return null;
  }
}

/** True when the draft holds something the saved shared budget doesn't. */
export function draftDiffers(draft: SharedDraft | null, saved: SharedData): boolean {
  return draft !== null && JSON.stringify(draft.data) !== JSON.stringify(parseShared(saved));
}

export function keepDraft(draft: SharedDraft): void {
  try {
    window.localStorage.setItem(SHARED_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage blocked or full: the page still works, it just can't keep the draft.
  }
}

export function readDraft(householdId: string): SharedDraft | null {
  try {
    const draft = parseDraft(window.localStorage.getItem(SHARED_DRAFT_KEY), householdId);
    // A draft for a shared budget this person is no longer in is of no use: drop it.
    if (!draft) window.localStorage.removeItem(SHARED_DRAFT_KEY);
    return draft;
  } catch {
    return null;
  }
}

export function dropDraft(): void {
  try {
    window.localStorage.removeItem(SHARED_DRAFT_KEY);
  } catch {
    // Storage blocked: nothing kept.
  }
}
