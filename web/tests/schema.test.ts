import { describe, expect, it } from "vitest";
import { saveScenarioSchema, taxInputsSchema } from "../lib/tax/schema";

describe("input validation", () => {
  it("accepts a normal estimate and fills missing fields with zero", () => {
    const r = taxInputsSchema.parse({ province: "QC", employment: 50000 });
    expect(r.employment).toBe(50000);
    expect(r.rrsp).toBe(0);
  });
  it("rejects unknown provinces, negative amounts and extra fields", () => {
    expect(taxInputsSchema.safeParse({ province: "XX" }).success).toBe(false);
    expect(taxInputsSchema.safeParse({ province: "ON", employment: -1 }).success).toBe(false);
    expect(taxInputsSchema.safeParse({ province: "ON", user_id: "someone-else" }).success).toBe(false);
  });
  it("limits scenario names", () => {
    const inputs = { province: "BC" };
    expect(saveScenarioSchema.safeParse({ name: "", inputs }).success).toBe(false);
    expect(saveScenarioSchema.safeParse({ name: "x".repeat(81), inputs }).success).toBe(false);
    expect(saveScenarioSchema.safeParse({ name: "My 2025", inputs }).success).toBe(true);
  });
});
