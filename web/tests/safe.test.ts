import { describe, expect, it } from "vitest";
import { settle } from "../lib/ui/safe";

describe("settle: a failed server call never blanks the page", () => {
  it("passes the answer through when the call works", async () => {
    expect(await settle(async () => "joined", "error")).toBe("joined");
  });
  it("gives the fallback when the connection drops", async () => {
    expect(await settle(() => Promise.reject(new TypeError("Failed to fetch")), "error")).toBe("error");
  });
  it("gives the fallback when the call throws before it starts", async () => {
    expect(
      await settle(() => {
        throw new Error("boom");
      }, false),
    ).toBe(false);
  });
});
