"use server";

import { cookies } from "next/headers";
import { logEvent } from "@/lib/audit";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { LOCALE_COOKIE } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export async function setLocale(formData: FormData) {
  const locale = formData.get("locale") === "fr" ? "fr" : "en";
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  revalidatePath("/", "layout");
}

export async function signOut() {
  const supabase = await createClient();
  if (supabase) {
    // Logged first, while the session can still write its own row.
    await logEvent(supabase, "sign_out");
    await supabase.auth.signOut();
  }
  redirect("/");
}
