"use server";

import { feedbackSchema } from "@/lib/feedback/schema";
import { getLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

/** `message` hands the person's words back after a failed send, so the form doesn't lose them. */
export type FeedbackState = { status: "idle" | "sent" | "error" | "off"; message?: string };

export async function sendFeedback(_prev: FeedbackState, formData: FormData): Promise<FeedbackState> {
  try {
    return await send(formData);
  } catch {
    // Database asleep or unreachable: say so and keep what they wrote.
    return { status: "error", message: typed(formData) };
  }
}

const typed = (formData: FormData) => String(formData.get("message") ?? "").slice(0, 2000);

async function send(formData: FormData): Promise<FeedbackState> {
  const parsed = feedbackSchema.safeParse({
    message: formData.get("message") ?? "",
    page: formData.get("page") ?? "",
    website: formData.get("website") ?? "",
  });
  if (!parsed.success) return { status: "error", message: typed(formData) };
  const supabase = await createClient();
  if (!supabase) return { status: "off" };
  const locale = await getLocale();
  // Insert only: the table's policy lets nobody read feedback back through the app.
  const { error } = await supabase
    .from("feedback")
    .insert({ message: parsed.data.message, page: parsed.data.page || null, locale });
  return error ? { status: "error", message: typed(formData) } : { status: "sent" };
}
