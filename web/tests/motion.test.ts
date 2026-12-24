import { describe, expect, it } from "vitest";
import { PILL_TUCK_AFTER, nextTucked } from "@/lib/ui/motion";
import { prePaintScript } from "@/lib/ui/prepaint";

describe("design step 19: the floating pill tucks on scroll down", () => {
  it("tucks past the first screen on a scroll down, comes back on a scroll up and near the top", () => {
    expect(nextTucked(false, 200, 260)).toBe(true);
    expect(nextTucked(true, 260, 240)).toBe(false);
    expect(nextTucked(true, 260, 262)).toBe(true);
    expect(nextTucked(false, 260, 262)).toBe(false);
    expect(nextTucked(true, 300, PILL_TUCK_AFTER)).toBe(false);
    expect(nextTucked(false, 0, 80)).toBe(false);
  });
});

describe("design step 19: the Home stack drops once a visit", () => {
  it("marks the page before paint when the stack already dropped this visit", () => {
    const attrs: Record<string, string> = {};
    const h = { setAttribute: (k: string, v: string) => (attrs[k] = v), removeAttribute: (k: string) => delete attrs[k] };
    const doc = { documentElement: h, querySelector: () => null, head: { appendChild: () => {} }, createElement: () => ({ setAttribute: () => {} }) };
    const win = { sessionStorage: { getItem: (k: string) => (k === "anna-stack-dropped" ? "1" : null) }, location: { pathname: "/" }, getComputedStyle: () => ({ getPropertyValue: () => "" }) };
    new Function("window", "document", "localStorage", prePaintScript())(win, doc, { getItem: () => null });
    expect(attrs["data-stack-played"]).toBe("1");
    const fresh: Record<string, string> = {};
    const doc2 = { ...doc, documentElement: { setAttribute: (k: string, v: string) => (fresh[k] = v), removeAttribute: () => {} } };
    new Function("window", "document", "localStorage", prePaintScript())({ ...win, sessionStorage: { getItem: () => null } }, doc2, { getItem: () => null });
    expect(fresh["data-stack-played"]).toBeUndefined();
  });
});
