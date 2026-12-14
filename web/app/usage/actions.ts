"use server";

import { getLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { countSchema } from "@/lib/usage/schema";

/**
 * Adds one anonymous count. Only the tool, the event and the language are sent;
 * the date is set by the database. Failures are ignored: counting never gets in
 * the way of a result.
 */
export async function addCount(input: { tool: string; event: string }): Promise<boolean> {
  const parsed = countSchema.safeParse(input);
  if (!parsed.success) return false;
  const supabase = await createClient();
  if (!supabase) return false;
  const locale = await getLocale();
  const { error } = await supabase.from("check_counts").insert({ ...parsed.data, locale });
  return !error;
}
