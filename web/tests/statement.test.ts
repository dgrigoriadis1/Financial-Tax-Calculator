import { describe, expect, it } from "vitest";
import { MAX_REMEMBERED, categorize, monthlyByCategory, parseStatement, readAmount, readDate, rememberCategories, summarize } from "../lib/statement/parse";
import { parseProfile } from "../lib/profile/schema";

// Made-up rows in the shapes Canadian banks export.
const headerNegative = `Account Type,Account Number,Transaction Date,Cheque Number,Description 1,Description 2,CAD$,USD$
Chequing,00000-0000000,10/1/2026,,METRO #123 MONTREAL,,-82.15,
Chequing,00000-0000000,10/3/2026,,UBER EATS,,-31.40,
Chequing,00000-0000000,10/5/2026,,PAYROLL DEPOSIT,,2100.00,
Chequing,00000-0000000,10/8/2026,,E-TRANSFER SENT,,-1500.00,
Chequing,00000-0000000,10/12/2026,,PETRO-CANADA 4421,,-60.00,
Chequing,00000-0000000,10/30/2026,,NETFLIX.COM,,-18.99,`;

const noHeaderDebitCredit = `2026-11-02,LOBLAWS 1001,95.40,,4000.00
2026-11-04,STARBUCKS #22,6.25,,3993.75
2026-11-15,REFUND AMAZON,,25.00,4018.75
2026-11-20,AMAZON.CA MKTP,40.00,,3978.75`;

const cardPositive = `Date,Description,Amount
2026-09-01,SHOPPERS DRUG MART #8,24.10
2026-09-15,PAYMENT - THANK YOU,-500.00
2026-09-20,CINEPLEX ODEON,30.00
2026-10-31,SHELL C12345,55.00`;

describe("statement reading", () => {
  it("reads dates and amounts in common shapes", () => {
    expect(readDate("10/31/2026")).toBe("2026-10-31");
    expect(readDate("2026-1-5")).toBe("2026-01-05");
    expect(readDate("15 Nov 2026")).toBe("2026-11-15");
    expect(readDate("Description")).toBeNull();
    expect(readAmount("1,234.56")).toBe(1234.56);
    expect(readAmount("45,10 $")).toBe(45.1);
    expect(readAmount("(12.00)")).toBe(-12);
    expect(readAmount("METRO")).toBeNull();
  });

  it("reads a chequing export where purchases are negative, leaving out pay and transfers", () => {
    const r = parseStatement(headerNegative);
    expect(r.transactions.map((t) => t.amount)).toEqual([82.15, 31.4, 60, 18.99]);
    expect(r.skipped).toBe(2);
  });

  it("reads a headerless debit and credit export, ignoring the balance and refunds", () => {
    const r = parseStatement(noHeaderDebitCredit);
    expect(r.transactions.map((t) => [t.description, t.amount])).toEqual([
      ["LOBLAWS 1001", 95.4],
      ["STARBUCKS #22", 6.25],
      ["AMAZON.CA MKTP", 40],
    ]);
  });

  it("reads a card export where purchases are positive", () => {
    const r = parseStatement(cardPositive);
    expect(r.transactions.map((t) => t.amount)).toEqual([24.1, 30, 55]);
  });
});

describe("statement sorting", () => {
  it("puts merchants in Anna's categories", () => {
    expect(categorize("UBER EATS")).toBe("dining");
    expect(categorize("UBER TRIP")).toBe("transit");
    expect(categorize("PETRO-CANADA GAS BAR")).toBe("gas");
    expect(categorize("ESPRESSO HOUSE")).toBe("other");
    expect(categorize("TICKETS ONLINE")).toBe("other");
    expect(categorize("HYDRO-QUEBEC")).toBe("utilities");
  });

  it("averages by month and lets a merchant be moved to another category", () => {
    const { transactions } = parseStatement(cardPositive);
    const s = summarize(transactions)!;
    expect(s.from).toBe("2026-09-01");
    expect(s.to).toBe("2026-10-31");
    expect(s.months).toBe(2);
    expect(monthlyByCategory(s)).toEqual({ pharmacy: 12, entertainment: 15, gas: 28 });
    const moved = summarize(transactions, { "CINEPLEX ODEON": "other" })!;
    expect(monthlyByCategory(moved).other).toBe(15);
  });
});

describe("remembered categories", () => {
  it("keeps earlier choices, updates changed ones and puts them last", () => {
    const out = rememberCategories({ "METRO": "grocery", "UBER": "transit" }, { "UBER": "dining", "IGA": "grocery" });
    expect(out).toEqual({ "METRO": "grocery", "UBER": "dining", "IGA": "grocery" });
    expect(Object.keys(out)).toEqual(["METRO", "UBER", "IGA"]);
  });

  it("drops the oldest past the limit, and anything that isn't a merchant name or category", () => {
    const many = Object.fromEntries(Array.from({ length: 5 }, (_, i) => [`SHOP ${i}`, "other" as const]));
    expect(Object.keys(rememberCategories(many, { "NEW": "gas" }, 3))).toEqual(["SHOP 3", "SHOP 4", "NEW"]);
    const bad = rememberCategories({}, { "…": "gas", "<b>": "gas", "OK": "nope" as never, "FINE": "gas" });
    expect(bad).toEqual({ "FINE": "gas" });
  });

  it("is read back safely from a saved profile", () => {
    expect(parseProfile({ merchantCategories: { "METRO": "grocery", "X": 5 } }).merchantCategories).toEqual({ "METRO": "grocery" });
    expect(parseProfile({}).merchantCategories).toEqual({});
    expect(Object.keys(parseProfile({ merchantCategories: Object.fromEntries(Array.from({ length: MAX_REMEMBERED + 20 }, (_, i) => [`S${i}`, "other"])) }).merchantCategories)).toHaveLength(MAX_REMEMBERED);
  });
});
