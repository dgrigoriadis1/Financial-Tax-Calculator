"use server";

import { getUser } from "@/lib/supabase/server";
import { newFeedToken } from "@/lib/calendar/ics";
import { logEvent } from "@/lib/audit";

/** The signed-in person's feed token, or null. */
export async function getFeedToken(): Promise<string | null> {
  const { supabase, user } = await getUser();
  if (!supabase || !user) return null;
  const { data } = await supabase.from("calendar_feeds").select("token").eq("user_id", user.id).maybeSingle();
  return data?.token ?? null;
}

/** Makes a new secret link, replacing any old one (which stops working at once). */
export async function makeFeedToken(): Promise<string | null> {
  const { supabase, user } = await getUser();
  if (!supabase || !user) return null;
  const token = newFeedToken();
  const { error } = await supabase.from("calendar_feeds").upsert({ user_id: user.id, token, created_at: new Date().toISOString() });
  if (error) return null;
  await logEvent(supabase, "calendar_link_created");
  return token;
}

/** Turns the link off. */
export async function turnOffFeed(): Promise<boolean> {
  const { supabase, user } = await getUser();
  if (!supabase || !user) return false;
  const { error } = await supabase.from("calendar_feeds").delete().eq("user_id", user.id);
  if (!error) await logEvent(supabase, "calendar_link_turned_off");
  return !error;
}
