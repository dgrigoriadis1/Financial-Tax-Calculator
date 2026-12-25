import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// One living financial profile (backlog 28; Dimitri, Dec 21, 2026: "everything is
// interconnected to one central source of truth ... all pulled back to one living
// financial profile"). Every figure a person types, or a connection pulls, is kept
// once, in the shared profile (web/lib/profile/). This test fails when code starts
// keeping something somewhere else: a new browser key, a new cookie, or a write to
// a new database table. Each exception below says why it is not profile data; see
// docs/PROFILE-MAP.md. To add one, add it here and to the map, with the reason.

const ROOT = join(__dirname, "..");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === "node_modules" ? [] : files(p);
    return /\.(ts|tsx)$/.test(name) ? [p] : [];
  });
}

const sources = ["app", "components", "lib"]
  .flatMap((d) => files(join(ROOT, d)))
  .concat(join(ROOT, "proxy.ts"))
  .map((f) => ({ file: relative(ROOT, f).split("\\").join("/"), text: readFileSync(f, "utf8") }));

/** Files allowed to write to browser storage, and why. */
const BROWSER_STORAGE: Record<string, string> = {
  "lib/profile/ProfileProvider.tsx": "the profile itself (anna_profile_v1)",
  "components/LookPicker.tsx": "look and colour preferences, not money",
  "lib/ui/HideAmounts.tsx": "the hide-amounts switch, not money",
  "lib/ui/view-transition.ts": "which stack opened which page, this tab only, for the way back to Home; not money",
  "components/HomeStack.tsx": "that the Home stack already dropped in this visit (sessionStorage, design step 19), no amounts",
  "components/WasThisUseful.tsx": "which tools were already counted this visit (sessionStorage), no amounts",
  "lib/household/draft.ts": "unsaved shared-budget changes, kept on this device only until saved (docs/RESILIENCE.md cases 12 and 14)",
  "lib/feedback/draft.ts": "the feedback box's words, kept on this device only until sent (docs/RESILIENCE.md case 7)",
};

/** Files allowed to set cookies, and why. */
const COOKIES: Record<string, string> = {
  "app/actions.ts": "language choice",
  "app/budget/shared/actions.ts": "a shared-budget invite token while signing in",
  "lib/supabase/server.ts": "the sign-in session",
  "proxy.ts": "the sign-in session",
};

/** Database tables code may write to, and why they're not the profile. */
const TABLES: Record<string, string> = {
  profiles: "the profile itself (profiles.details)",
  tax_scenarios: "named snapshots of a tax estimate the person chose to save, each with its result",
  calendar_feeds: "the private calendar feed token",
  households: "shared budget: several people, own row rules, not one person's profile",
  household_members: "shared budget members and their nicknames",
  feedback: "feedback messages",
  check_counts: "anonymous counts of checks run, no amounts",
  audit_events: "security log of account events",
};

/** Database functions code may call, and why. */
const FUNCTIONS: Record<string, string> = {
  delete_my_account: "deletes the account and everything in it",
  calendar_feed: "reads the calendar feed for a token",
  create_household: "shared budget: several people, own tables and row rules",
  create_household_invite: "shared budget",
  set_member_can_edit: "shared budget",
  leave_household: "shared budget",
  join_household: "shared budget",
  take_request_slot: "abuse limit on sign-in, feedback and counts: a hashed address kept under an hour, no profile data",
};

const found = (re: RegExp) =>
  sources.flatMap(({ file, text }) => [...text.matchAll(re)].map((m) => ({ file, name: m[1] ?? "" })));

describe("one living financial profile", () => {
  it("keeps browser storage writes to the profile and the listed exceptions", () => {
    const writers = found(/\b(?:localStorage|sessionStorage)\s*\.\s*setItem\s*\(/g).map((h) => h.file);
    const db = found(/\bindexedDB\b/g).map((h) => h.file);
    const outside = [...new Set([...writers, ...db])].filter((f) => !(f in BROWSER_STORAGE));
    expect(outside, "store it in the shared profile (useProfile().update) instead").toEqual([]);
  });

  it("keeps the profile's own key inside web/lib/profile", () => {
    const keyUsers = found(/PROFILE_STORAGE_KEY|["']anna_profile_v1["']/g)
      .map((h) => h.file)
      .filter((f) => !f.startsWith("lib/profile/"));
    // Deleting an account also forgets the profile in this browser.
    expect([...new Set(keyUsers)]).toEqual(["app/account/DeleteAccount.tsx"]);
  });

  it("sets cookies only for sign-in, language and invites", () => {
    const setters = found(/(?:cookies\(\)\)|cookieStore|\.cookies)\s*\.\s*set\s*\(|document\s*\.\s*cookie\s*=/g).map((h) => h.file);
    expect([...new Set(setters)].filter((f) => !(f in COOKIES))).toEqual([]);
  });

  it("writes only to the listed tables", () => {
    const writes = found(/\.from\(\s*["']([a-z_]+)["']\s*\)\s*\.\s*(?:insert|upsert|update)\s*\(/g);
    expect(writes.length).toBeGreaterThan(0);
    expect(writes.filter((w) => !(w.name in TABLES)).map((w) => `${w.file}: ${w.name}`)).toEqual([]);
  });

  it("calls only the listed database functions", () => {
    const calls = found(/\.rpc\(\s*["']([a-z_]+)["']/g);
    expect(calls.length).toBeGreaterThan(0);
    expect(calls.filter((c) => !(c.name in FUNCTIONS)).map((c) => `${c.file}: ${c.name}`)).toEqual([]);
  });

  it("finds every exception still in use, so the lists stay honest", () => {
    const text = sources.map((s) => s.text).join("\n");
    for (const f of Object.keys(BROWSER_STORAGE)) expect(sources.some((s) => s.file === f), f).toBe(true);
    for (const table of Object.keys(TABLES)) expect(text.includes(`"${table}"`), table).toBe(true);
    for (const fn of Object.keys(FUNCTIONS)) expect(text.includes(`"${fn}"`), fn).toBe(true);
  });
});
