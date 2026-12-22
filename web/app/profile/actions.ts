"use server";

import { getUser } from "@/lib/supabase/server";
import { EMPTY_PROFILE, hasDetails, parseProfile, type Profile } from "@/lib/profile/schema";
import type { SaveAnswer } from "@/lib/profile/sync";

/**
 * The signed-in user's saved profile, or null when signed out or nothing is saved. A read that
 * fails throws, so the page keeps last time's figures and says when they were last updated
 * (docs/design/speed.md tip 3) instead of treating the account as empty.
 */
export async function getSavedProfile(): Promise<Profile | null> {
  const { supabase, user } = await getUser();
  if (!supabase || !user) return null;
  const { data, error } = await supabase.from("profiles").select("details").eq("id", user.id).maybeSingle();
  if (error) throw new Error("The account's profile couldn't be read");
  if (!data) return null;
  const profile = parseProfile(data.details);
  return hasDetails(profile) ? profile : null;
}

/** Saves the profile to the signed-in user's own row. Cleaned on the server; the browser's copy is never trusted. */
export async function saveProfileToAccount(raw: unknown): Promise<SaveAnswer> {
  const { supabase, user } = await getUser();
  // The sign-in ended while the page was open: the page keeps the change and asks to sign in again.
  if (!supabase) return { ok: false };
  if (!user) return { ok: false, reason: "signedOut" };
  const profile = raw === null ? EMPTY_PROFILE : parseProfile(raw);
  const { error } = await supabase
    .from("profiles")
    .update({ details: hasDetails(profile) ? profile : {}, details_updated_at: new Date().toISOString() })
    .eq("id", user.id);
  return { ok: !error };
}
