import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EMPTY_PROFILE, parseProfile } from "../lib/profile/schema";
import { COUNTED_TOOLS, COUNT_EVENTS, TOOL_PAGES, countSchema } from "../lib/usage/schema";

const migration = readFileSync(
  new URL("../../supabase/migrations/20261214080000_check_counts.sql", import.meta.url),
  "utf8",
);

describe("anonymous check counts", () => {
  it("accepts only a known tool and event", () => {
    expect(countSchema.safeParse({ tool: "money_check", event: "result" }).success).toBe(true);
    expect(countSchema.safeParse({ tool: "money_check", event: "deleted" }).success).toBe(false);
    expect(countSchema.safeParse({ tool: "budget", event: "useful" }).success).toBe(false);
  });

  it("refuses anything extra, such as amounts or ids", () => {
    expect(countSchema.safeParse({ tool: "tax", event: "useful", income: 80000 }).success).toBe(false);
    expect(countSchema.safeParse({ tool: "tax", event: "useful", user_id: "x" }).success).toBe(false);
  });

  it("matches the database checks", () => {
    for (const tool of COUNTED_TOOLS) expect(migration).toContain(`'${tool}'`);
    for (const event of COUNT_EVENTS) expect(migration).toContain(`'${event}'`);
    expect(migration).toMatch(/grant insert \(tool, event, locale\) on public\.check_counts to anon, authenticated;/);
    expect(migration).not.toMatch(/user_id|grant select/);
  });

  it("links each tool to its own page", () => {
    for (const tool of COUNTED_TOOLS) expect(TOOL_PAGES[tool]).toMatch(/^\/[a-z/-]+$/);
  });

  it("keeps counting off unless the person turns it on", () => {
    expect(EMPTY_PROFILE.countChecks).toBe(false);
    expect(parseProfile({}).countChecks).toBe(false);
    expect(parseProfile({ countChecks: "yes" }).countChecks).toBe(false);
    expect(parseProfile({ countChecks: true }).countChecks).toBe(true);
  });
});
