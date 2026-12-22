import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";
import {
  MIN_FILL_MS,
  clientAddress,
  formStamp,
  isRateLimitError,
  sameOrigin,
  sentTooFast,
  takeSlot,
  visitorKey,
} from "../lib/security/limits";

// docs/SECURITY-LAUNCH.md items 10 (rate limits), 13 (headers) and 14 (bot protection).

const h = (init: Record<string, string>) => new Headers(init);
const migration = readFileSync(
  new URL("../../supabase/migrations/20261222090000_request_slots.sql", import.meta.url),
  "utf8",
);

describe("visitor key for the per-visitor limit", () => {
  it("reads the address Vercel reports, first hop only", () => {
    expect(clientAddress(h({ "x-real-ip": "203.0.113.7" }))).toBe("203.0.113.7");
    expect(clientAddress(h({ "x-forwarded-for": "198.51.100.2, 10.0.0.1" }))).toBe("198.51.100.2");
    expect(clientAddress(h({}))).toBe("unknown");
  });

  it("is a hash that never contains the address and changes each day", () => {
    const day1 = visitorKey(h({ "x-real-ip": "203.0.113.7" }), new Date("2026-12-22T12:00:00Z"));
    const day1Later = visitorKey(h({ "x-real-ip": "203.0.113.7" }), new Date("2026-12-22T23:00:00Z"));
    const day2 = visitorKey(h({ "x-real-ip": "203.0.113.7" }), new Date("2026-12-23T01:00:00Z"));
    const other = visitorKey(h({ "x-real-ip": "203.0.113.8" }), new Date("2026-12-22T12:00:00Z"));
    expect(day1).toMatch(/^[0-9a-f]{64}$/);
    expect(day1).not.toContain("203");
    expect(day1).toBe(day1Later);
    expect(day1).not.toBe(day2);
    expect(day1).not.toBe(other);
  });
});

describe("taking a slot", () => {
  const client = (result: { data: unknown; error: unknown } | Error) => ({
    rpc: async () => {
      if (result instanceof Error) throw result;
      return result;
    },
  });

  it("refuses only when the database says the limit is reached", async () => {
    expect(await takeSlot(client({ data: true, error: null }), "sign_in", "a".repeat(64))).toBe(true);
    expect(await takeSlot(client({ data: false, error: null }), "sign_in", "a".repeat(64))).toBe(false);
  });

  it("lets the request through when the database is asleep or the function isn't there yet", async () => {
    expect(await takeSlot(client({ data: null, error: { message: "function not found" } }), "feedback", "a".repeat(64))).toBe(true);
    expect(await takeSlot(client(new Error("network")), "count", "a".repeat(64))).toBe(true);
  });

  it("asks for the named function with only a bucket and the hash", async () => {
    const calls: unknown[] = [];
    await takeSlot({ rpc: async (...args: unknown[]) => (calls.push(args), { data: true, error: null }) }, "count", "b".repeat(64));
    expect(calls).toEqual([["take_request_slot", { p_bucket: "count", p_key: "b".repeat(64) }]]);
  });

  it("knows the database's rate-limit refusals", () => {
    expect(isRateLimitError({ message: "feedback rate limit" })).toBe(true);
    expect(isRateLimitError({ message: "duplicate key" })).toBe(false);
    expect(isRateLimitError(null)).toBe(false);
  });
});

describe("bot checks", () => {
  it("refuses a form sent faster than a person could, or without the page's time", () => {
    const now = 1_766_400_000_000;
    expect(sentTooFast(formStamp(now - 500), now)).toBe(true);
    expect(sentTooFast(formStamp(now - MIN_FILL_MS - 1), now)).toBe(false);
    expect(sentTooFast(formStamp(now - 6 * 3_600_000), now)).toBe(false);
    expect(sentTooFast(null, now)).toBe(true);
    expect(sentTooFast("", now)).toBe(true);
    expect(sentTooFast("soon", now)).toBe(true);
    expect(sentTooFast(formStamp(now + 3_600_000), now)).toBe(true);
  });

  it("accepts posts from this site and refuses another site's", () => {
    expect(sameOrigin(h({ origin: "https://anna.example", host: "anna.example" }))).toBe(true);
    expect(sameOrigin(h({ origin: "https://anna.example", "x-forwarded-host": "anna.example", host: "internal" }))).toBe(true);
    expect(sameOrigin(h({ origin: "https://evil.example", host: "anna.example" }))).toBe(false);
    expect(sameOrigin(h({ origin: "null", host: "anna.example" }))).toBe(false);
    expect(sameOrigin(h({ host: "anna.example" }))).toBe(true);
  });

  it("keeps the hidden trap field on both public forms", () => {
    for (const file of ["../app/feedback/FeedbackForm.tsx", "../app/sign-in/SignInForm.tsx"]) {
      const text = readFileSync(new URL(file, import.meta.url), "utf8");
      expect(text).toMatch(/name="website" tabIndex=\{-1\}/);
    }
    expect(readFileSync(new URL("../app/feedback/FeedbackForm.tsx", import.meta.url), "utf8")).toContain('name="shown"');
  });

  it("checks the trap, the origin and the per-visitor limit in the server actions", () => {
    const feedback = readFileSync(new URL("../app/feedback/actions.ts", import.meta.url), "utf8");
    const signIn = readFileSync(new URL("../app/sign-in/actions.ts", import.meta.url), "utf8");
    const counts = readFileSync(new URL("../app/usage/actions.ts", import.meta.url), "utf8");
    for (const text of [feedback, signIn]) {
      expect(text).toContain('formData.get("website")');
      expect(text).toContain("sameOrigin(h)");
    }
    expect(feedback).toContain("sentTooFast(");
    expect(feedback).toContain('takeSlot(supabase, "feedback"');
    expect(signIn).toContain('takeSlot(supabase, "sign_in"');
    expect(counts).toContain('takeSlot(supabase, "count"');
  });
});

describe("the request_slots migration", () => {
  it("keeps the table out of the API: row security on, no policies, no grants", () => {
    expect(migration).toMatch(/^-- anna:function-only request_slots$/m);
    expect(migration).toContain("alter table public.request_slots enable row level security;");
    expect(migration).not.toMatch(/create policy/i);
    expect(migration).not.toMatch(/grant [^;]* on (?:table )?public\.request_slots/i);
  });

  it("sets the limits in the database, not from the caller", () => {
    expect(migration).toContain("p_bucket = 'sign_in' then per_visitor := 5; overall := 300;");
    expect(migration).toContain("p_bucket = 'feedback' then per_visitor := 3; overall := 60;");
    expect(migration).toContain("p_bucket = 'count' then per_visitor := 120; overall := 5000;");
    expect(migration).toMatch(/create function public\.take_request_slot\(p_bucket text, p_key text\)/);
    expect(migration).toMatch(/security definer\s+set search_path = ''/);
  });

  it("stores only a hash and deletes it within an hour", () => {
    expect(migration).toContain("check (key_hash ~ '^[0-9a-f]{64}$')");
    const table = migration.match(/create table public\.request_slots \(([^;]*)\);/)![1];
    expect(table).not.toMatch(/user_id|email|ip_address|inet/);
    expect(migration).toContain("created_at < now() - interval '1 hour'");
  });
});

describe("security headers", () => {
  it("sends the full set on every page", async () => {
    const rules = await nextConfig.headers!();
    const all = rules.find((r) => r.source === "/:path*")!;
    const get = (key: string) => all.headers.find((x) => x.key === key)?.value ?? "";
    expect(get("X-Frame-Options")).toBe("DENY");
    expect(get("X-Content-Type-Options")).toBe("nosniff");
    expect(get("Strict-Transport-Security")).toMatch(/max-age=\d{8}/);
    expect(get("Cross-Origin-Opener-Policy")).toBe("same-origin");
    expect(get("Cross-Origin-Resource-Policy")).toBe("same-origin");
    const csp = get("Content-Security-Policy");
    for (const part of ["default-src 'self'", "object-src 'none'", "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'"]) {
      expect(csp).toContain(part);
    }
    expect(nextConfig.poweredByHeader).toBe(false);
  });

  it("caps how much one form or save may send", () => {
    expect(nextConfig.experimental?.serverActions?.bodySizeLimit).toBe("1mb");
  });
});
