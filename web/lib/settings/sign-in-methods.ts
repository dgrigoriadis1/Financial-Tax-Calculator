/**
 * The ways to sign in to Anna, in one list (idea 30, Dimitri Dec 21, 2026: "the different sign-in
 * options, all simple and easy to adapt"). Settings and the sign-in page both read this list, so a
 * new way to sign in is one entry here.
 *
 * Only the email link works today (Supabase `signInWithOtp`). The others are listed as "Not
 * available yet" and nothing about them is switched on. Turning one on needs Dimitri's yes and his
 * setup first: the provider's own developer account (Google Cloud, Apple Developer), its keys
 * entered in Supabase > Authentication > Sign In / Providers, and the site's address added to
 * the provider's allowed return addresses. Then set `available: true` here; the sign-in page
 * shows its "Continue with" button, and `signInWithProvider` (app/sign-in/actions.ts) accepts it.
 * Check that the CSP's `form-action` lets the browser go on to the provider. Passkeys aren't a
 * Supabase sign-in provider, so they need a flow of their own before they can be turned on.
 */
export type SignInMethodId = "email" | "google" | "apple" | "passkey";

export type OAuthProvider = "google" | "apple";

export type SignInMethod =
  | { id: "email"; kind: "email"; available: boolean }
  | { id: SignInMethodId; kind: "oauth"; provider: OAuthProvider; available: boolean }
  | { id: SignInMethodId; kind: "passkey"; available: boolean };

export const SIGN_IN_METHODS: readonly SignInMethod[] = [
  { id: "email", kind: "email", available: true },
  { id: "google", kind: "oauth", provider: "google", available: false },
  { id: "apple", kind: "oauth", provider: "apple", available: false },
  { id: "passkey", kind: "passkey", available: false },
];

export type SignInRow = { id: SignInMethodId; state: "active" | "later" };

/** The list Settings shows: the ways that work first, then the ones not available yet. */
export function signInRows(methods: readonly SignInMethod[] = SIGN_IN_METHODS): SignInRow[] {
  const rows = methods.map((m) => ({ id: m.id, state: m.available ? ("active" as const) : ("later" as const) }));
  return [...rows.filter((r) => r.state === "active"), ...rows.filter((r) => r.state === "later")];
}

/** True when the email link is switched on (the sign-in page shows its form). */
export function emailAvailable(methods: readonly SignInMethod[] = SIGN_IN_METHODS): boolean {
  return methods.some((m) => m.kind === "email" && m.available);
}

/** The provider sign-ins that are switched on, for the sign-in page's "Continue with" buttons. */
export function oauthMethods(methods: readonly SignInMethod[] = SIGN_IN_METHODS) {
  return methods.filter((m): m is Extract<SignInMethod, { kind: "oauth" }> => m.kind === "oauth" && m.available);
}

/** The switched-on provider sign-in with this id, or null. The server checks every request with this. */
export function oauthMethod(id: string, methods: readonly SignInMethod[] = SIGN_IN_METHODS) {
  return oauthMethods(methods).find((m) => m.id === id) ?? null;
}

/**
 * The address to send a person to after asking Supabase to start a provider sign-in, or null when
 * it isn't one we trust. `signInWithOAuth` builds `<Supabase URL>/auth/v1/authorize?provider=...`;
 * anything else (another host, another path, another provider, plain http on a live site) is
 * refused, so this action can never be used to bounce someone to a site of an attacker's choosing.
 */
export function providerRedirect(url: unknown, supabaseUrl: string, provider: OAuthProvider): string | null {
  if (typeof url !== "string" || url.length > 4096) return null;
  try {
    const base = new URL(supabaseUrl);
    const target = new URL(url);
    if (base.protocol !== "https:" || target.protocol !== "https:") return null;
    if (target.origin !== base.origin || target.username || target.password) return null;
    if (target.pathname !== "/auth/v1/authorize") return null;
    if (target.searchParams.get("provider") !== provider) return null;
    return target.href;
  } catch {
    return null;
  }
}
