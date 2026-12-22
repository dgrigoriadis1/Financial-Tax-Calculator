"use server";

import { headers } from "next/headers";
import { getLocale } from "@/lib/i18n/server";
import { takeSlot, visitorKey } from "@/lib/security/limits";
import { createClient } from "@/lib/supabase/server";
import { countSchema } from "@/lib/usage/schema";

/**
 * Adds one anonymous count. Only the tool, the event and the language are sent;
 * the date is set by the database. Failures are ignored: counting never gets in
 * the way of a result. A visitor sending more than the per-visitor limit
 * (public.take_request_slot) is simply not counted.
 */
export async function addCount(input: { tool: string; event: string }): Promise<boolean> {
  const parsed = countSchema.safeParse(input);
  if (!parsed.success) return false;
  const supabase = await createClient();
  if (!supabase) return false;
  if (!(await takeSlot(supabase, "count", visitorKey(await headers())))) return false;
  const locale = await getLocale();
  const { error } = await supabase.from("check_counts").insert({ ...parsed.data, locale });
  return !error;
}
