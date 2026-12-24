import { describe, expect, it } from "vitest";
import { PULL_DISTANCE, pullStarts } from "@/lib/ui/pull";

describe("design step 19, moment 4: pull down on Home to re-read the profile", () => {
  it("starts only from the top of the page, far enough, and not while one runs", () => {
    expect(pullStarts(true, PULL_DISTANCE, false)).toBe(true);
    expect(pullStarts(true, PULL_DISTANCE - 1, false)).toBe(false);
    expect(pullStarts(false, 200, false)).toBe(false);
    expect(pullStarts(true, 200, true)).toBe(false);
  });
});
