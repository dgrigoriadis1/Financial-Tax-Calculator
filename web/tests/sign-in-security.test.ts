import { beforeEach, describe, expect, it, vi } from "vitest";
import { oauthMethod, providerRedirect, type SignInMethod } from "../lib/settings/sign-in-methods";
import { sameOrigin } from "../lib/security/limits";

// Security review of the provider sign-in and the email link, Dec 22, 2026 (docs/SECURITY-LAUNCH.md,
// TECHNICAL 3.44). The server actions run here with Next.js, Supabase and the limits mocked.

const SUPABASE = "https://abc.supabase.co";
const AUTHORIZE = `${SUPABASE}/auth/v1/authorize?provider=google&redirect_to=https%3A%2F%2Fanna.example%2Fauth%2Fcallback`;

describe("providerRedirect: only Supabase's own authorize address for that provider", () => {
  it("accepts the address signInWithOAuth builds", () => {
    expect(providerRedirect(AUTHORIZE, SUPABASE, "google")).toBe(AUTHORIZE);
  });

  it.each([
    ["another site", "https://evil.example/auth/v1/authorize?provider=google"],
    ["a look-alike host", "https://abc.supabase.co.evil.example/auth/v1/authorize?provider=google"],
    ["a user name in front of the host", "https://abc.supabase.co@evil.example/auth/v1/authorize?provider=google"],
    ["plain http", "http://abc.supabase.co/auth/v1/authorize?provider=google"],
    ["another path", `${SUPABASE}/auth/v1/logout?provider=google`],
    ["another provider", `${SUPABASE}/auth/v1/authorize?provider=apple`],
    ["no provider", `${SUPABASE}/auth/v1/authorize`],
    ["a relative path", "/auth/v1/authorize?provider=google"],
    ["a script address", "javascript:alert(1)"],
    ["nothing", null],
    ["not text", ["https://abc.supabase.co/auth/v1/authorize?provider=google"]],
  ])("refuses %s", (_why, url) => {
    expect(providerRedirect(url, SUPABASE, "google")).toBeNull();
  });

  it("refuses everything when Supabase's own address is missing or not https", () => {
    expect(providerRedirect(AUTHORIZE, "", "google")).toBeNull();
    expect(providerRedirect(AUTHORIZE.replace("https:", "http:"), "http://abc.supabase.co", "google")).toBeNull();
  });
});

describe("sameOrigin with requireOrigin", () => {
  const h = (init: Record<string, string>) => new Headers(init);
  it("refuses a missing Origin only when asked to", () => {
    expect(sameOrigin(h({ host: "anna.example" }))).toBe(true);
    expect(sameOrigin(h({ host: "anna.example" }), true)).toBe(false);
  });
  it("still needs the Origin to match the host", () => {
    expect(sameOrigin(h({ host: "anna.example", origin: "https://anna.example" }), true)).toBe(true);
    expect(sameOrigin(h({ host: "anna.example", origin: "https://evil.example" }), true)).toBe(false);
  });
});

// The server actions, with their outside world mocked.
const env = { headers: new Headers(), slot: true, oauth: vi.fn(), otp: vi.fn(), methods: [] as SignInMethod[] };
vi.mock("next/headers", () => ({ headers: async () => env.headers }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));
vi.mock("@/lib/supabase/config", () => ({ supabaseUrl: SUPABASE }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { signInWithOAuth: env.oauth, signInWithOtp: env.otp }, rpc: async () => ({ data: env.slot, error: null }) }),
}));
vi.mock("@/lib/settings/sign-in-methods", async (orig) => {
  const real = await orig<typeof import("../lib/settings/sign-in-methods")>();
  return { ...real, oauthMethod: (id: string) => real.oauthMethod(id, env.methods) };
});

const { signInWithProvider, requestMagicLink } = await import("../app/sign-in/actions");
const GOOGLE_ON: SignInMethod[] = [
  { id: "email", kind: "email", available: true },
  { id: "google", kind: "oauth", provider: "google", available: true },
  { id: "apple", kind: "oauth", provider: "apple", available: false },
];
const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};
const landing = async (p: Promise<unknown>) => {
  try {
    await p;
    return "no redirect";
  } catch (e) {
    return String((e as Error).message);
  }
};

beforeEach(() => {
  env.headers = new Headers({ host: "anna.example", origin: "https://anna.example" });
  env.slot = true;
  env.methods = GOOGLE_ON;
  env.oauth = vi.fn(async () => ({ data: { url: AUTHORIZE }, error: null }));
  env.otp = vi.fn(async () => ({ error: null }));
});

describe("signInWithProvider", () => {
  it("as shipped (every provider off), refuses every method without calling Supabase", async () => {
    env.methods = [];
    for (const method of ["google", "apple", "passkey", "email", "github", ""]) {
      expect(await landing(signInWithProvider(form({ method })))).toBe("REDIRECT /sign-in?link=provider");
    }
    expect(oauthMethod("google")).toBeNull();
    expect(env.oauth).not.toHaveBeenCalled();
  });

  it("refuses a method that is listed but not available", async () => {
    expect(await landing(signInWithProvider(form({ method: "apple" })))).toBe("REDIRECT /sign-in?link=provider");
    expect(env.oauth).not.toHaveBeenCalled();
  });

  it("once a provider is on, sends the person only to Supabase's authorize address", async () => {
    expect(await landing(signInWithProvider(form({ method: "google" })))).toBe(`REDIRECT ${AUTHORIZE}`);
    expect(env.oauth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: "https://anna.example/auth/callback", skipBrowserRedirect: true },
    });
  });

  it("never follows an address Supabase didn't build for that provider (no open redirect)", async () => {
    for (const url of ["https://evil.example/", `${SUPABASE}/auth/v1/authorize?provider=apple`, "//evil.example"]) {
      env.oauth = vi.fn(async () => ({ data: { url }, error: null }));
      expect(await landing(signInWithProvider(form({ method: "google" })))).toBe("REDIRECT /sign-in?link=provider");
    }
    env.oauth = vi.fn(async () => ({ data: { url: AUTHORIZE }, error: { message: "nope" } }));
    expect(await landing(signInWithProvider(form({ method: "google" })))).toBe("REDIRECT /sign-in?link=provider");
    env.oauth = vi.fn(async () => {
      throw new Error("down");
    });
    expect(await landing(signInWithProvider(form({ method: "google" })))).toBe("REDIRECT /sign-in?link=provider");
  });

  it("refuses a post from another site, or one with no Origin", async () => {
    env.headers = new Headers({ host: "anna.example", origin: "https://evil.example" });
    expect(await landing(signInWithProvider(form({ method: "google" })))).toBe("REDIRECT /sign-in?link=provider");
    env.headers = new Headers({ host: "anna.example" });
    expect(await landing(signInWithProvider(form({ method: "google" })))).toBe("REDIRECT /sign-in?link=provider");
    expect(env.oauth).not.toHaveBeenCalled();
  });

  it("takes a sign-in slot like the email link, and says wait when they're used up", async () => {
    env.slot = false;
    expect(await landing(signInWithProvider(form({ method: "google" })))).toBe("REDIRECT /sign-in?link=wait");
    expect(env.oauth).not.toHaveBeenCalled();
  });
});

describe("requestMagicLink gives nothing away about who has an account", () => {
  const send = () => requestMagicLink({ status: "idle" }, form({ email: "someone@example.com" }));
  it("says sent when Supabase refuses a new address because new accounts are off", async () => {
    env.otp = vi.fn(async () => ({ error: { status: 422, code: "signup_disabled", message: "Signups not allowed for otp" } }));
    expect(await send()).toEqual({ status: "sent", email: "someone@example.com" });
  });
  it("says sent when Supabase's own limit is hit, and error only for a real failure", async () => {
    env.otp = vi.fn(async () => ({ error: { status: 429, code: "over_email_send_rate_limit" } }));
    expect((await send()).status).toBe("sent");
    env.otp = vi.fn(async () => ({ error: { status: 500, code: "unexpected_failure" } }));
    expect((await send()).status).toBe("error");
  });
});
