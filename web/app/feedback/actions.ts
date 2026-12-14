"use server";

import { feedbackSchema } from "@/lib/feedback/schema";
import { getLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export type FeedbackState = { status: "idle" | "sent" | "error" | "off" };

export async function sendFeedback(_prev: FeedbackState, formData: FormData): Promise<FeedbackState> {
  const parsed = feedbackSchema.safeParse({
    message: formData.get("message") ?? "",
    page: formData.get("page") ?? "",
    website: formData.get("website") ?? "",
  });
  if (!parsed.success) return { status: "error" };
  const supabase = await createClient();
  if (!supabase) return { status: "off" };
  const locale = await getLocale();
  // Insert only: the table's policy lets nobody read feedback back through the app.
  const { error } = await supabase
    .from("feedback")
    .insert({ message: parsed.data.message, page: parsed.data.page || null, locale });
  return { status: error ? "error" : "sent" };
}
