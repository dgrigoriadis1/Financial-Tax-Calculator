"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type SignInState = { status: "idle" | "sent" | "error" | "off" };

const emailSchema = z.string().trim().toLowerCase().email().max(254);

export async function requestMagicLink(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const supabase = await createClient();
  if (!supabase) return { status: "off" };
  const email = emailSchema.safeParse(formData.get("email"));
  if (!email.success) return { status: "error" };

  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const { error } = await supabase.auth.signInWithOtp({
    email: email.data,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });
  // Same answer whether or not the address has an account, so nobody can probe for members.
  return { status: error && error.status !== 429 ? "error" : "sent" };
}
