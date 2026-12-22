"use server";

import { headers } from "next/headers";
import { feedbackSchema } from "@/lib/feedback/schema";
import { getLocale } from "@/lib/i18n/server";
import { isRateLimitError, sameOrigin, sentTooFast, takeSlot, visitorKey } from "@/lib/security/limits";
import { createClient } from "@/lib/supabase/server";

/**
 * `message` hands the person's words back after a failed send, so the form doesn't lose them.
 * `wait` means too many messages from here in a short time.
 */
export type FeedbackState = { status: "idle" | "sent" | "error" | "off" | "wait"; message?: string };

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
  // Hidden field people never fill; bots often do. Answer as if sent, so they learn nothing.
  if (String(formData.get("website") ?? "") !== "") return { status: "sent" };
  const h = await headers();
  if (!sameOrigin(h)) return { status: "error", message: typed(formData) };
  // Sent before a person could have read the form, or without the time the page put in it.
  // A person who was very quick just sends again; their words stay in the box.
  if (sentTooFast(formData.get("shown"))) return { status: "error", message: typed(formData) };
  const parsed = feedbackSchema.safeParse({
    message: formData.get("message") ?? "",
    page: formData.get("page") ?? "",
  });
  if (!parsed.success) return { status: "error", message: typed(formData) };
  const supabase = await createClient();
  if (!supabase) return { status: "off" };
  if (!(await takeSlot(supabase, "feedback", visitorKey(h)))) return { status: "wait", message: typed(formData) };
  const locale = await getLocale();
  // Insert only: the table's policy lets nobody read feedback back through the app.
  const { error } = await supabase
    .from("feedback")
    .insert({ message: parsed.data.message, page: parsed.data.page || null, locale });
  if (error) return { status: isRateLimitError(error) ? "wait" : "error", message: typed(formData) };
  return { status: "sent" };
}
