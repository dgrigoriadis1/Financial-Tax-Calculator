import { describe, expect, it } from "vitest";
import { STACK_HREF, STACK_IDS, stackForPath } from "../lib/dashboard/stacks";

// Design step 11 (Dec 23): on an iPad held sideways, a tool page shows Home's stacks list with its own stack selected.
describe("the stack a tool page belongs to", () => {
  it("finds each stack from its own page", () => {
    for (const id of STACK_IDS) if (!STACK_HREF[id].includes("#")) expect(stackForPath(STACK_HREF[id])).toBe(id);
  });
  it("gives a page that two stacks open into to the one that opens it at the top", () => {
    expect(stackForPath("/tools/benefits")).toBe("benefits");
    expect(stackForPath("/tools/savings-room/")).toBe("room");
    expect(stackForPath("/budget")).toBe("budget");
  });
  it("finds none for a page no stack opens", () => {
    expect(stackForPath("/tools/tax-notice")).toBeNull();
    expect(stackForPath("/dashboard")).toBeNull();
  });
});
