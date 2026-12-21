import { NextResponse, type NextRequest } from "next/server";
import { JOIN_COOKIE } from "@/lib/household/schema";
import { createClient } from "@/lib/supabase/server";
import { logEvent } from "@/lib/audit";

/** Finishes a magic-link sign-in. Only ever redirects within this site. */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const supabase = await createClient();
  if (code && supabase) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    // Someone who opened a shared-budget invite before signing in goes back to it.
    const next = request.cookies.has(JOIN_COOKIE) ? "/budget/shared/join" : "/account";
    if (!error) {
      await logEvent(supabase, "sign_in");
      return NextResponse.redirect(new URL(next, url.origin));
    }
  }
  // An expired, used or broken link: back to sign-in, which says so and offers a new link.
  return NextResponse.redirect(new URL("/sign-in?link=expired", url.origin));
}
