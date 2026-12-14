import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabasePublishableKey, supabaseUrl } from "@/lib/supabase/config";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { feedProfile } from "@/lib/household/schema";
import { todayIso } from "@/lib/budget/engine";
import { buildIcs, feedEvents, isFeedToken, plainLabels } from "@/lib/calendar/ics";

export const dynamic = "force-dynamic";

/**
 * The private calendar feed. A calendar app fetches this link with no
 * sign-in, so the secret token in the path is the only key: it's checked by
 * a database function that returns the saved details for that token alone,
 * with the owner's share of a shared budget when they have one.
 */
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token: raw } = await params;
  const token = raw.replace(/\.ics$/, "");
  const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!isFeedToken(token) || !isSupabaseConfigured()) return notFound();

  const supabase = createClient(supabaseUrl, supabasePublishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.rpc("calendar_feed", { feed_token: token });
  if (error || data == null) return notFound();

  const url = new URL(request.url);
  const locale = url.searchParams.get("lang") === "fr" ? "fr" : "en";
  const labels = plainLabels(dictionaries[locale].calendar);
  const money = (n: number) =>
    new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n);
  const events = feedEvents(feedProfile(data), todayIso(), labels, money, url.origin);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return new Response(buildIcs(events, labels.calendarName, stamp), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="anna.ics"',
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
