"use server";

import { getUser } from "@/lib/supabase/server";
import { EMPTY_PROFILE, hasDetails, parseProfile, type Profile } from "@/lib/profile/schema";

/** The signed-in user's saved profile, or null when signed out or nothing is saved. */
export async function getSavedProfile(): Promise<Profile | null> {
  const { supabase, user } = await getUser();
  if (!supabase || !user) return null;
  const { data, error } = await supabase.from("profiles").select("details").eq("id", user.id).maybeSingle();
  if (error || !data) return null;
  const profile = parseProfile(data.details);
  return hasDetails(profile) ? profile : null;
}

/** Saves the profile to the signed-in user's own row. Cleaned on the server; the browser's copy is never trusted. */
export async function saveProfileToAccount(raw: unknown): Promise<{ ok: boolean }> {
  const { supabase, user } = await getUser();
  if (!supabase || !user) return { ok: false };
  const profile = raw === null ? EMPTY_PROFILE : parseProfile(raw);
  const { error } = await supabase
    .from("profiles")
    .update({ details: hasDetails(profile) ? profile : {}, details_updated_at: new Date().toISOString() })
    .eq("id", user.id);
  return { ok: !error };
}
