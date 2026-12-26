import "server-only";
import { createClient } from "@/lib/supabase/server";
import { activeOffers, fromRow, torontoToday, type BankOffer, type OfferRow } from "./offers";

/** Pauses between tries while the database wakes up. */
const RETRY_WAITS_MS = [1500, 4000];

/**
 * New-client offers open today (Toronto's date), read from Supabase with the
 * publishable key under the table's public read policy. Empty when accounts
 * are off, the table isn't there yet, or the database stays asleep.
 */
export async function loadOffers(locale: "en" | "fr"): Promise<BankOffer[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const query = () =>
    supabase
      .from("bank_offers")
      .select("id, institution, kind, title_en, title_fr, gets_en, gets_fr, eligibility_en, eligibility_fr, cap, cap_basis, length_days, starts_on, ends_on, terms_url, checked_on")
      .eq("active", true);
  try {
    // The free database sleeps when nobody has used it for a while; try again twice before giving up.
    let { data, error } = await query();
    for (const wait of RETRY_WAITS_MS) {
      if (!error && data) break;
      // A missing table (migration not applied yet) won't appear on a retry.
      if (error && /does not exist|schema cache/i.test(error.message)) return [];
      await new Promise((r) => setTimeout(r, wait));
      ({ data, error } = await query());
    }
    if (error || !data) return [];
    const offers = (data as unknown as OfferRow[]).map((r) => fromRow(r, locale)).filter((o): o is BankOffer => o !== null);
    return activeOffers(offers, torontoToday());
  } catch {
    return [];
  }
}
