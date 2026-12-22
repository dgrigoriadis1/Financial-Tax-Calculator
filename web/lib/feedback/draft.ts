/**
 * The feedback box's words, kept on this device while they're typed, so a reload, a closed tab
 * or a send that failed loses nothing (docs/RESILIENCE.md case 7; same idea as the shared budget's
 * `anna_shared_draft`, lib/household/draft.ts). Dropped once the feedback is sent, or when the box
 * is emptied. Nothing here is sent anywhere.
 */
import { cleanMessage, firstChars } from "../security/text";

export const FEEDBACK_DRAFT_KEY = "anna_feedback_draft";
/** The same limit as the form and the server (lib/feedback/schema.ts). */
export const FEEDBACK_MAX = 2000;

/** Reads a stored draft as clean text; anything that isn't text, or is blank, counts as none. */
export function parseFeedbackDraft(raw: string | null): string {
  return firstChars(cleanMessage(raw), FEEDBACK_MAX);
}

export function keepFeedbackDraft(text: string): void {
  try {
    if (cleanMessage(text) === "") window.localStorage.removeItem(FEEDBACK_DRAFT_KEY);
    // Kept as typed (spaces and line breaks included) so the box comes back exactly; cleaned on read.
    else window.localStorage.setItem(FEEDBACK_DRAFT_KEY, text.slice(0, FEEDBACK_MAX * 2));
  } catch {
    // Storage blocked or full: the form still works, it just can't keep the draft.
  }
}

export function readFeedbackDraft(): string {
  try {
    return parseFeedbackDraft(window.localStorage.getItem(FEEDBACK_DRAFT_KEY));
  } catch {
    return "";
  }
}

export function dropFeedbackDraft(): void {
  try {
    window.localStorage.removeItem(FEEDBACK_DRAFT_KEY);
  } catch {
    // Storage blocked: nothing kept.
  }
}
