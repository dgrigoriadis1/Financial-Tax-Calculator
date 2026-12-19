import { describe, expect, it } from "vitest";
import { expectedSlips, lastDayOfFebruaryOrNext, t3Due } from "../lib/slips/engine";
import { EMPTY_PROFILE } from "../lib/profile/schema";

describe("tax slip checklist", () => {
  it("moves a weekend due date to Monday", () => {
    expect(lastDayOfFebruaryOrNext(2027)).toBe("2027-03-01"); // Feb 28, 2027 is a Sunday
    expect(lastDayOfFebruaryOrNext(2026)).toBe("2026-03-02"); // Feb 28, 2026 is a Saturday
    expect(lastDayOfFebruaryOrNext(2028)).toBe("2028-02-29"); // leap year, a Tuesday
  });

  it("gives T3 slips 90 days after the year", () => {
    expect(t3Due(2026)).toBe("2027-03-31");
  });

  it("lists the slips a Québec salary with investments and an FHSA points to", () => {
    const p = {
      ...EMPTY_PROFILE,
      province: "QC" as const,
      income: 70000,
      rrsp: 3000,
      fhsaRoom: 8000,
      assets: [{ kind: "nonRegistered" as const, name: "", value: 10000, feePct: 0, accountFee: 0, interest: 0, eligDiv: 0, nonEligDiv: 0, stocksPct: 0 }],
    };
    const r = expectedSlips(p, 2026);
    expect(r.map((s) => s.id)).toEqual(["t4", "rl1", "t5", "t4fhsa", "t3", "rrspReceipt"]);
    expect(r.find((s) => s.id === "rl1")!.dueOn).toBe("2027-02-28");
    expect(r.find((s) => s.id === "rrspReceipt")!.dueOn).toBeNull();
  });

  it("expects nothing from an empty profile", () => {
    expect(expectedSlips(EMPTY_PROFILE, 2026)).toEqual([]);
  });
});
