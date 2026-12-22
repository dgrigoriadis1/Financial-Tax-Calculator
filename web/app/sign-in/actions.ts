"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { sameOrigin, takeSlot, visitorKey } from "@/lib/security/limits";
import { oauthMethod, providerRedirect } from "@/lib/settings/sign-in-methods";
import { supabaseUrl } from "@/lib/supabase/config";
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
    // Same answer whether or not the address has an account, so nobody can probe for members. That
    // includes "signup_disabled", which Supabase gives only for an address with no account if new
    // accounts are ever switched off there.
    return error && error.status !== 429 && error.code !== "signup_disabled" ? { status: "error", email: typed } : { status: "sent", email: email.data };
  } catch {
    // Sign-in service unreachable or waking up: say so and keep the address.
    return { status: "error", email: typed };
  }
}

/**
 * Starts a sign-in with a provider such as Google or Apple, only if lib/settings/sign-in-methods.ts
 * has it switched on. None is today, so every call goes back to the sign-in page. The provider
 * returns to /auth/callback, which finishes it like an email link.
 *
 * Security review, Dec 22, 2026 (docs/SECURITY-LAUNCH.md): the method must be switched on; the
 * request must come from a page on this site, with its Origin header; it takes a sign-in slot like
 * the email link, so a script can't use it to hammer Supabase; and the only place it sends anyone
 * is the authorize address Supabase gave back for that provider (`providerRedirect`).
 */
export async function signInWithProvider(formData: FormData): Promise<void> {
  const method = oauthMethod(String(formData.get("method") ?? "").slice(0, 32));
  if (!method) redirect(PROVIDER_FAILED);
  const h = await headers();
  if (!sameOrigin(h, true)) redirect(PROVIDER_FAILED);
  const supabase = await createClient().catch(() => null);
  if (!supabase) redirect(PROVIDER_FAILED);
  if (!(await takeSlot(supabase, "sign_in", visitorKey(h)))) redirect("/sign-in?link=wait");
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const { data, error } = await supabase.auth
    .signInWithOAuth({ provider: method.provider, options: { redirectTo: `${origin}/auth/callback`, skipBrowserRedirect: true } })
    .catch(() => ({ data: { url: null }, error: true }));
  const target = error ? null : providerRedirect(data?.url, supabaseUrl, method.provider);
  if (!target) redirect(PROVIDER_FAILED);
  redirect(target);
}

const PROVIDER_FAILED = "/sign-in?link=provider";
