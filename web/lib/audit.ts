import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Account events for the security log (supabase/migrations/20261220090000_audit_events.sql).
 * Only the event name and time are kept: no amounts, details or free text.
 */
export const AUDIT_EVENTS = [
  "sign_in", "sign_out", "household_created", "household_joined", "household_left",
  "invite_created", "member_access_changed", "worth_shared", "worth_unshared",
  "calendar_link_created", "calendar_link_turned_off",
] as const;
export type AuditEvent = (typeof AUDIT_EVENTS)[number];

/** Adds one row for the signed-in person. Best effort: a failed log never blocks what they did. */
export async function logEvent(supabase: SupabaseClient | null, event: AuditEvent): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from("audit_events").insert({ event });
  } catch {
    // The action already happened; the log is a record, not a gate.
  }
}
