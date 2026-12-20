import { describe, expect, it } from "vitest";
import { PRIVACY_OFFICER, officerNamed } from "../lib/privacy";

describe("person in charge of personal information", () => {
  it("is blank until Dimitri names someone", () => {
    expect(officerNamed()).toBe(false);
    expect(PRIVACY_OFFICER.name).toBe("");
  });
  it("counts as named only with both a name and an email", () => {
    expect(officerNamed({ name: "A Person", email: "" })).toBe(false);
    expect(officerNamed({ name: "A Person", email: "a@example.com" })).toBe(true);
  });
});
