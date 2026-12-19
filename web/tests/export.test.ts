import { describe, expect, it } from "vitest";
import { buildXlsx, columnName, crc32 } from "../lib/export/xlsx";
import { profileSheets } from "../lib/export/profile";
import { en } from "../lib/i18n/dictionaries";
import { EMPTY_PROFILE } from "../lib/profile/schema";

describe("Excel export", () => {
  it("computes the zip checksum and column names", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
    expect(columnName(0)).toBe("A");
    expect(columnName(25)).toBe("Z");
    expect(columnName(26)).toBe("AA");
  });

  it("writes a zip with one part per sheet, text escaped", () => {
    const bytes = buildXlsx([{ name: "A/B", rows: [["<b>&", 5]] }]);
    const text = new TextDecoder().decode(bytes);
    expect(bytes[0]).toBe(0x50); // "PK"
    expect(text).toContain("xl/worksheets/sheet1.xml");
    expect(text).toContain("&lt;b&gt;&amp;");
    expect(text).toContain('name="A B"');
    expect(text).not.toContain("<b>&");
  });

  it("puts the profile's details, budget and net worth on seven sheets", () => {
    const p = { ...EMPTY_PROFILE, income: 70000, assets: [{ kind: "tfsa" as const, name: "Mine", value: 20000, feePct: 0.2, accountFee: 0, interest: 0, eligDiv: 0, nonEligDiv: 0, stocksPct: 0 }], debts: [{ kind: "card" as const, balance: 900, rate: 20.99 }] };
    const sheets = profileSheets(p, en);
    expect(sheets.map((s) => s.name)).toEqual(["Details", "Spending", "Regular costs", "Planned", "What you own", "What you owe", "RESPs"]);
    expect(sheets[0].rows[2]).toEqual([en.check.income, 70000]);
    expect(sheets[4].rows[1]).toEqual(["TFSA", "Mine", 20000, 0.2, 0]);
    expect(sheets[5].rows[1]).toEqual(["Credit card", 900, 20.99]);
  });
});
