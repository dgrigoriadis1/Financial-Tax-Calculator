import { describe, expect, it } from "vitest";
import { computeGains, INCLUSION_RATE, parseTrades, readAction, TEMPLATE_CSV, type Trade } from "../lib/gains/engine";

const t = (date: string, kind: Trade["kind"], units: number, amount: number, fee = 0, symbol = "ABC"): Trade => ({ date, symbol, kind, units, amount, fee });

describe("CRA example 1, identical properties (special rules page, checked 2026-12-19)", () => {
  // 100 shares for $1,500; 150 more for $3,000; 200 sold for $3,600; 350 bought for $7,350.
  const trades = [
    t("2005-01-10", "buy", 100, 1500),
    t("2006-03-10", "buy", 150, 3000),
    t("2008-05-10", "sell", 200, 3600),
    t("2009-07-10", "buy", 350, 7350),
  ];
  const r = computeGains(trades);

  it("averages the cost: $18.00 a share before the sale", () => {
    const before = computeGains(trades.slice(0, 2));
    expect(before.holdings[0].acbPerUnit).toBeCloseTo(18, 6);
    expect(before.holdings[0].acb).toBe(4500);
  });

  it("the 2008 sale has an ACB of $3,600 and no gain, leaving 50 shares at $900", () => {
    expect(r.sales).toHaveLength(1);
    expect(r.sales[0]).toMatchObject({ units: 200, proceeds: 3600, acb: 3600, gain: 0, unitsLeft: 50 });
    expect(r.sales[0].acbPerUnitLeft).toBeCloseTo(18, 6);
  });

  it("after the 2009 buy, 400 shares at $20.63", () => {
    expect(r.holdings[0].units).toBe(400);
    expect(r.holdings[0].acb).toBe(8250);
    expect(Math.round(r.holdings[0].acbPerUnit * 100) / 100).toBe(20.63);
  });
});

describe("CRA's mutual fund example, last step", () => {
  it("reinvesting $721.65 for 36.2821 units on 563.7228 units costing $10,309.30 gives $18.38", () => {
    const r = computeGains([t("2020-01-01", "buy", 563.7228, 10309.3), t("2020-12-31", "buy", 36.2821, 721.65)]);
    expect(r.holdings[0].acb).toBe(11030.95);
    expect(r.holdings[0].units).toBeCloseTo(600.0049, 6);
    expect(Math.round(r.holdings[0].acbPerUnit * 100) / 100).toBe(18.38);
  });
});

describe("gains and losses", () => {
  it("adds commissions to the cost and takes them off the proceeds", () => {
    const r = computeGains([t("2026-01-05", "buy", 10, 1000, 10), t("2026-09-01", "sell", 10, 1500, 10)]);
    expect(r.sales[0]).toMatchObject({ acb: 1010, gain: 480 });
    expect(r.years[0]).toMatchObject({ year: 2026, gains: 480, losses: 0, net: 480, taxable: 240 });
    expect(INCLUSION_RATE).toBe(0.5);
  });

  it("nets losses against gains in the year and taxes half of what's left", () => {
    const r = computeGains([
      t("2026-01-05", "buy", 10, 1000, 0, "AAA"),
      t("2026-01-05", "buy", 10, 1000, 0, "BBB"),
      t("2026-03-01", "sell", 10, 1600, 0, "AAA"),
      t("2026-06-01", "sell", 10, 800, 0, "BBB"),
    ]);
    expect(r.years[0]).toMatchObject({ gains: 600, losses: 200, net: 400, taxable: 200 });
  });

  it("a net loss for the year has nothing taxable", () => {
    const r = computeGains([t("2026-01-05", "buy", 10, 1000), t("2026-03-01", "sell", 10, 700)]);
    expect(r.years[0]).toMatchObject({ net: -300, taxable: 0 });
  });

  it("splits totals by the year of each sale, newest first", () => {
    const r = computeGains([t("2025-01-05", "buy", 20, 2000), t("2025-12-01", "sell", 10, 1200), t("2026-02-01", "sell", 10, 900)]);
    expect(r.years.map((y) => [y.year, y.net])).toEqual([[2026, -100], [2025, 200]]);
  });

  it("buys on the day of a sale count before it", () => {
    const r = computeGains([t("2026-02-01", "sell", 5, 600), t("2026-02-01", "buy", 5, 500)]);
    expect(r.oversold).toEqual([]);
    expect(r.sales[0].gain).toBe(100);
  });

  it("leaves out a sale of more units than the file shows held", () => {
    const r = computeGains([t("2026-01-05", "buy", 5, 500), t("2026-02-01", "sell", 6, 700)]);
    expect(r.sales).toEqual([]);
    expect(r.oversold).toEqual([{ date: "2026-02-01", symbol: "ABC" }]);
    expect(r.holdings[0].units).toBe(5);
  });

  it("selling everything clears the holding", () => {
    const r = computeGains([t("2026-01-05", "buy", 3, 100), t("2026-02-01", "sell", 3, 130)]);
    expect(r.holdings).toEqual([]);
  });
});

describe("return of capital", () => {
  it("lowers the ACB", () => {
    const r = computeGains([t("2026-01-05", "buy", 100, 2000), t("2026-06-30", "roc", 0, 150)]);
    expect(r.holdings[0].acb).toBe(1850);
    expect(r.sales).toEqual([]);
  });

  it("an ACB below zero is a capital gain and the ACB becomes zero", () => {
    const r = computeGains([t("2026-01-05", "buy", 10, 100), t("2026-06-30", "roc", 0, 130)]);
    expect(r.sales[0]).toMatchObject({ gain: 30, fromNegativeAcb: true, units: 0 });
    expect(r.holdings[0].acb).toBe(0);
    expect(r.years[0].taxable).toBe(15);
  });
});

describe("superficial losses", () => {
  it("flags a loss when the same symbol is bought back within 30 days and still held", () => {
    const r = computeGains([t("2026-01-05", "buy", 10, 1000), t("2026-03-01", "sell", 10, 800), t("2026-03-20", "buy", 10, 820)]);
    expect(r.sales[0].superficial).toBe(true);
    expect(r.years[0].superficialCount).toBe(1);
  });

  it("does not flag it when the buy back is more than 30 days later", () => {
    const r = computeGains([t("2026-01-05", "buy", 10, 1000), t("2026-03-01", "sell", 10, 800), t("2026-04-05", "buy", 10, 820)]);
    expect(r.sales[0].superficial).toBe(false);
  });

  it("does not flag it when nothing is held 30 days after", () => {
    const r = computeGains([t("2026-02-20", "buy", 10, 1000), t("2026-03-01", "sell", 10, 800)]);
    expect(r.sales[0].superficial).toBe(false);
  });

  it("never flags a gain", () => {
    const r = computeGains([t("2026-01-05", "buy", 10, 1000), t("2026-03-01", "sell", 10, 1200), t("2026-03-10", "buy", 10, 1200)]);
    expect(r.sales[0].superficial).toBe(false);
  });
});

describe("reading brokerage files", () => {
  it("reads Anna's template", () => {
    const p = parseTrades(TEMPLATE_CSV);
    expect(p.trades).toEqual([
      { date: "2026-01-15", symbol: "XEQT", kind: "buy", units: 100, amount: 3000, fee: 0 },
      { date: "2026-06-10", symbol: "XEQT", kind: "sell", units: 40, amount: 1350, fee: 0 },
    ]);
    expect(computeGains(p.trades).sales[0].gain).toBe(150);
  });

  it("reads a Questrade-style export: trade date first, gross amount, negative quantities, other currencies left out", () => {
    const csv = [
      "Transaction Date,Settlement Date,Action,Symbol,Description,Quantity,Price,Gross Amount,Commission,Net Amount,Currency,Account #,Activity Type,Account Type",
      "2026-01-05 12:00:00 AM,2026-01-07 12:00:00 AM,Buy,VFV.TO,VANGUARD S&P 500,20,100.00,-2000.00,-4.95,-2004.95,CAD,123,Trades,Margin",
      "2026-04-10 12:00:00 AM,2026-04-14 12:00:00 AM,Sell,VFV.TO,VANGUARD S&P 500,-10,120.00,1200.00,-4.95,1195.05,CAD,123,Trades,Margin",
      "2026-04-11 12:00:00 AM,2026-04-15 12:00:00 AM,Buy,AAPL,APPLE INC,5,200.00,-1000.00,0,-1000.00,USD,123,Trades,Margin",
      "2026-04-20 12:00:00 AM,2026-04-20 12:00:00 AM,DIV,VFV.TO,DIVIDEND,0,0,0,0,12.50,CAD,123,Dividends,Margin",
    ].join("\n");
    const p = parseTrades(csv);
    expect(p).toMatchObject({ foreign: 1, skipped: 1, unreadable: 0, noHeader: false });
    expect(p.trades.map((x) => [x.date, x.kind, x.units, x.amount, x.fee])).toEqual([
      ["2026-01-05", "buy", 20, 2000, 4.95],
      ["2026-04-10", "sell", 10, 1200, 4.95],
    ]);
    // ACB of 10 units = (2000 + 4.95) / 2; gain = 1200 - 4.95 - 1002.475
    expect(computeGains(p.trades).sales[0].gain).toBe(192.58);
  });

  it("works out the amount from units and price when there's no amount column", () => {
    const p = parseTrades("Date,Type,Ticker,Shares,Price\n2026-03-01,Purchase,XBB,10,28.50");
    expect(p.trades[0]).toMatchObject({ kind: "buy", units: 10, amount: 285 });
  });

  it("takes the commission back out of a net amount", () => {
    const p = parseTrades("Date,Action,Symbol,Quantity,Net Amount,Commission\n2026-03-01,Buy,XBB,10,-289.95,4.95\n2026-05-01,Sell,XBB,10,295.05,4.95");
    expect(p.trades.map((x) => x.amount)).toEqual([285, 300]);
  });

  it("reads French headers and actions, with day-first dates", () => {
    const p = parseTrades("Date;Opération;Symbole;Quantité;Montant;Frais\n15/01/2026;Achat;XEQT;10;300,00;0\n20/03/2026;Vente;XEQT;10;350,00;0");
    expect(p.trades.map((x) => [x.date, x.kind])).toEqual([["2026-01-15", "buy"], ["2026-03-20", "sell"]]);
  });

  it("says so when there's no header with a date, an action and a symbol", () => {
    expect(parseTrades("2026-01-01,something,12.00").noHeader).toBe(true);
  });

  it("counts rows it can't read", () => {
    const p = parseTrades("date,action,symbol,units,amount\nnot a date,buy,XEQT,1,10\n2026-01-01,sell,XEQT,0,10");
    expect(p.unreadable).toBe(2);
  });

  it("knows reinvestments and returns of capital", () => {
    expect(readAction("Reinvested dividend")).toBe("buy");
    expect(readAction("Reinvest")).toBe("buy");
    expect(readAction("DRIP")).toBe("buy");
    expect(readAction("Return of capital")).toBe("roc");
    expect(readAction("Remboursement de capital")).toBe("roc");
    expect(readAction("Dividend")).toBe(null);
  });
});
