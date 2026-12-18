import { describe, expect, it } from "vitest";
import { MAX_REMEMBERED, categorize, isOfx, monthlyByCategory, parseOfx, parseStatement, parseStatementFile, readAmount, readDate, rememberCategories, summarize } from "../lib/statement/parse";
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

// Made-up OFX exports: OFX 1 (SGML, leaf tags not closed) from a card, OFX 2 (XML) from chequing.
const ofxCard = `OFXHEADER:100
DATA:OFXSGML
VERSION:102

<OFX>
<CREDITCARDMSGSRSV1><CCSTMTTRNRS><CCSTMTRS><CURDEF>CAD
<BANKTRANLIST>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261103120000[-5:EST]<TRNAMT>-82.15<FITID>1<NAME>METRO #123 MONTREAL</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261105<TRNAMT>-31.40<FITID>2<NAME>UBER EATS<MEMO>Order 55</STMTTRN>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261110<TRNAMT>500.00<FITID>3<NAME>PAYMENT THANK YOU</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261212<TRNAMT>-18.99<FITID>4<NAME>NETFLIX.COM</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261214<TRNAMT>-9.50<FITID>5<NAME>A&amp;W #44</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>bad<TRNAMT>-5.00<FITID>6<NAME>NO DATE</STMTTRN>
</BANKTRANLIST></CCSTMTRS></CCSTMTTRNRS></CREDITCARDMSGSRSV1></OFX>`;

const ofxChequing = `<?xml version="1.0" encoding="UTF-8"?>
<?OFX OFXHEADER="200" VERSION="220"?>
<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>
<STMTTRN><TRNTYPE>POS</TRNTYPE><DTPOSTED>20261102</DTPOSTED><TRNAMT>-60.00</TRNAMT><FITID>a</FITID><NAME>PETRO-CANADA 4421</NAME></STMTTRN>
<STMTTRN><TRNTYPE>ATM</TRNTYPE><DTPOSTED>20261103</DTPOSTED><TRNAMT>-100.00</TRNAMT><FITID>b</FITID><NAME>BRANCH 12</NAME></STMTTRN>
<STMTTRN><TRNTYPE>DIRECTDEP</TRNTYPE><DTPOSTED>20261115</DTPOSTED><TRNAMT>2100.00</TRNAMT><FITID>c</FITID><NAME>EMPLOYER</NAME></STMTTRN>
<STMTTRN><TRNTYPE>XFER</TRNTYPE><DTPOSTED>20261116</DTPOSTED><TRNAMT>-1500.00</TRNAMT><FITID>d</FITID><NAME>TO SAVINGS</NAME></STMTTRN>
<STMTTRN><TRNTYPE>DIRECTDEBIT</TRNTYPE><DTPOSTED>20261120</DTPOSTED><TRNAMT>-75.20</TRNAMT><FITID>e</FITID><MEMO>HYDRO QUEBEC</MEMO></STMTTRN>
</BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;

describe("OFX and QFX files", () => {
  it("tells OFX from CSV", () => {
    expect(isOfx(ofxCard)).toBe(true);
    expect(isOfx(ofxChequing)).toBe(true);
    expect(isOfx(cardPositive)).toBe(false);
  });

  it("reads an OFX 1 card export: purchases in, payments out, entities decoded", () => {
    const r = parseOfx(ofxCard);
    expect(r.transactions).toEqual([
      { date: "2026-11-03", description: "METRO #123 MONTREAL", amount: 82.15 },
      { date: "2026-11-05", description: "UBER EATS", amount: 31.4 },
      { date: "2026-12-12", description: "NETFLIX.COM", amount: 18.99 },
      { date: "2026-12-14", description: "A&W #44", amount: 9.5 },
    ]);
    expect(r.skipped).toBe(1);
    expect(r.unreadable).toBe(1);
  });

  it("reads an OFX 2 chequing export and leaves out cash, pay and transfers", () => {
    const r = parseOfx(ofxChequing);
    expect(r.transactions.map((x) => [x.description, x.amount])).toEqual([
      ["PETRO-CANADA 4421", 60],
      ["HYDRO QUEBEC", 75.2],
    ]);
    expect(r.skipped).toBe(3);
    expect(categorize(r.transactions[0].description)).toBe("gas");
    expect(categorize(r.transactions[1].description)).toBe("utilities");
  });

  it("picks the reader by content, whatever the file is called", () => {
    expect(parseStatementFile(ofxCard).transactions).toHaveLength(4);
    expect(parseStatementFile(cardPositive).transactions).toHaveLength(3);
  });
});

describe("French bank exports", () => {
  it("reads full month names in French and English", () => {
    expect(readDate("3 novembre 2026")).toBe("2026-11-03");
    expect(readDate("15 décembre 2026")).toBe("2026-12-15");
    expect(readDate("1 février 2026")).toBe("2026-02-01");
    expect(readDate("12 août 2026")).toBe("2026-08-12");
    expect(readDate("November 3, 2026")).toBe("2026-11-03");
    expect(readDate("3 September 2026")).toBe("2026-09-03");
  });

  it("reads a minus sign written as the Unicode minus", () => {
    expect(readAmount("−82,15")).toBe(-82.15);
    expect(readAmount("− 1 234,56 $")).toBe(-1234.56);
  });

  it("reads slashed dates day first when the file shows a day above 12", () => {
    expect(readDate("03/11/2026", true)).toBe("2026-11-03");
    expect(readDate("03/11/2026")).toBe("2026-03-11");
    const dayFirst = `Date,Description,Retrait,Dépôt
03/11/2026,METRO PLUS #123,"82,15",
14/11/2026,SAQ 23014,"45,90",
05/12/2026,PAIE EMPLOYEUR,,"2 100,00"`;
    const r = parseStatement(dayFirst);
    expect(r.transactions.map((x) => x.date)).toEqual(["2026-11-03", "2026-11-14"]);
    // Month first stays the default when nothing shows otherwise.
    const monthFirst = `Date,Description,Amount
11/03/2026,METRO,-82.15
11/14/2026,SAQ,-45.90`;
    expect(parseStatement(monthFirst).transactions.map((x) => x.date)).toEqual(["2026-11-03", "2026-11-14"]);
  });
});
