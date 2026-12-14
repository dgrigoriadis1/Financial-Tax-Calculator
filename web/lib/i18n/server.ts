import "server-only";
import { cookies, headers } from "next/headers";
import { DEFAULT_LOCALE, dictionaries, type Dictionary, type Locale } from "./dictionaries";

export const LOCALE_COOKIE = "anna_locale";

export async function getLocale(): Promise<Locale> {
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (fromCookie === "en" || fromCookie === "fr") return fromCookie;
  const accept = (await headers()).get("accept-language") ?? "";
  return accept.toLowerCase().startsWith("fr") ? "fr" : DEFAULT_LOCALE;
}

export async function getDictionary(): Promise<{ locale: Locale; t: Dictionary }> {
  const locale = await getLocale();
  return { locale, t: dictionaries[locale] };
}
