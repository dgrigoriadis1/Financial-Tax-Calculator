/**
 * Supabase settings come from environment variables only. The publishable
 * (anon) key is safe in the browser because every table is protected by
 * row-level security. The service role key must never be used in this app.
 */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export function isSupabaseConfigured(): boolean {
  return supabaseUrl.startsWith("https://") && supabasePublishableKey.length > 0;
}
