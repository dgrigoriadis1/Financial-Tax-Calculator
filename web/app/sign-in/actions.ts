"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { sameOrigin, takeSlot, visitorKey } from "@/lib/security/limits";
import { createClient } from "@/lib/supabase/server";

/**
 * `email` hands the address back after a failed send, so the person doesn't type it again, and names where a sent link went.
 * `wait` means too many link requests from here in a short time.
 */
export type SignInState = { status: "idle" | "sent" | "error" | "off" | "wait"; email?: string };

const emailSchema = z.string().trim().toLowerCase().email().max(254);

export async function requestMagicLink(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const typed = String(formData.get("email") ?? "").slice(0, 254);
  try {
    const supabase = await createClient();
    if (!supabase) return { status: "off" };
    // Hidden field people never fill; bots often do. Answer as if sent, so they learn nothing.
    if (String(formData.get("website") ?? "") !== "") return { status: "sent" };
    const email = emailSchema.safeParse(formData.get("email"));
    if (!email.success) return { status: "error", email: typed };

    const h = await headers();
    if (!sameOrigin(h)) return { status: "error", email: typed };
    // Per-visitor limit. Supabase limits sign-in by address too, but it sees Vercel's
    // address for every request from this form, so one script could use up everyone's share.
    if (!(await takeSlot(supabase, "sign_in", visitorKey(h)))) return { status: "wait", email: typed };
    const origin = process.env.NEXT_PUBLIC_SITE_URL ?? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
    const { error } = await supabase.auth.signInWithOtp({
      email: email.data,
      options: { emailRedirectTo: `${origin}/auth/callback` },
    });
    // Same answer whether or not the address has an account, so nobody can probe for members.
    return error && error.status !== 429 ? { status: "error", email: typed } : { status: "sent", email: email.data };
  } catch {
    // Sign-in service unreachable or waking up: say so and keep the address.
    return { status: "error", email: typed };
  }
}
