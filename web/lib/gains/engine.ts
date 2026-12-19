/**
 * Capital gains tracker (Wealthica review, batch 5): works out the adjusted
 * cost base (ACB) and the capital gain or loss on each sale from a list of
 * trades, the way CRA describes it for identical properties. Runs in the
 * browser only: the brokerage file is read here and never sent or kept.
 *
 * CRA's rules, checked 2026-12-19:
 * - Identical properties use the average cost: the total cost of all units,
 *   acquisition expenses such as commissions included, divided by the units
 *   held. A sale takes out ACB per unit × units sold and leaves the per-unit
 *   ACB of what's left unchanged.
 *   https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12700-capital-gains/special-rules-other-transactions.html
 * - The gain or loss is the proceeds minus the outlays and expenses of the
 *   sale minus the ACB (line 12700).
 *   https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12700-capital-gains.html
 * - Reinvested distributions buy more units and add to the ACB; a return of
 *   capital lowers it, and an ACB that goes below zero is a capital gain,
 *   after which the ACB is zero (same special rules page).
 * - CRA administers the enacted inclusion rate of one-half: half of a net
 *   capital gain is taxable.
 *   https://www.canada.ca/en/revenue-agency/news/newsroom/tax-tips/tax-tips-2025/update-cra-administration-proposed-capital-gains-taxation-changes.html
 * - A loss on a sale is a superficial loss, and can't be claimed then, when
 *   the same property was bought in the 30 days before or after the sale and
 *   is still held 30 days after it. Anna only flags these; the denied loss is
 *   added to the cost of the units bought back, which needs the person's own
 *   records to work out.
 *   https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12700-capital-gains/capital-losses-deductions.html
 *
 * Every amount is in Canadian dollars. Trades in another currency have to be
 * converted at the rate of the day of each trade first, so the reader leaves
 * them out and counts them.
 */
import { readAmount, readDate, splitCsv } from "../statement/parse";

export const GAINS_CHECKED_ON = "2026-12-19";
export const INCLUSION_RATE = 0.5;
export const GAINS_SOURCES = {
  acb: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12700-capital-gains/special-rules-other-transactions.html",
  line12700: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12700-capital-gains.html",
  inclusion: "https://www.canada.ca/en/revenue-agency/news/newsroom/tax-tips/tax-tips-2025/update-cra-administration-proposed-capital-gains-taxation-changes.html",
  superficial: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12700-capital-gains/capital-losses-deductions.html",
} as const;

export const MAX_TRADES = 5000;
const SUPERFICIAL_DAYS = 30;

export type TradeKind = "buy" | "sell" | "roc";

export interface Trade {
  /** YYYY-MM-DD */
  date: string;
  symbol: string;
  kind: TradeKind;
  /** Units bought or sold; 0 for a return of capital. */
  units: number;
  /** Gross dollars: cost of a buy, proceeds of a sale, cash of a return of capital. Always positive. */
  amount: number;
  /** Commission or other cost of the trade. */
  fee: number;
}

export interface Sale {
  date: string;
  symbol: string;
  units: number;
  proceeds: number;
  fee: number;
  acb: number;
  gain: number;
  /** Units left after the sale and their ACB per unit. */
  unitsLeft: number;
  acbPerUnitLeft: number;
  /** A loss with a buy of the same symbol 30 days either side and units still held after. */
  superficial: boolean;
  /** A return of capital that took the ACB below zero (units is 0). */
  fromNegativeAcb?: boolean;
}

export interface Holding {
  symbol: string;
  units: number;
  acb: number;
  acbPerUnit: number;
}

export interface YearTotal {
  year: number;
  gains: number;
  losses: number;
  net: number;
  /** Half of a positive net gain. */
  taxable: number;
  superficialCount: number;
}

export interface GainsResult {
  sales: Sale[];
  holdings: Holding[];
  years: YearTotal[];
  /** Sells for more units than the file shows held, left out. */
  oversold: { date: string; symbol: string }[];
}

// toFixed first so a half cent stored as 0.4999… still rounds up, as on a slip.
const round2 = (v: number) => Math.round(Number((v * 100).toFixed(6))) / 100;
const dayNumber = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10))) / 86_400_000;

const ORDER: Record<TradeKind, number> = { buy: 0, roc: 1, sell: 2 };

/** Works out each sale's gain with the average cost method, symbol by symbol, in date order. */
export function computeGains(input: Trade[]): GainsResult {
  const trades = input
    .slice(0, MAX_TRADES)
    .map((t, i) => ({ ...t, symbol: t.symbol.trim().toUpperCase(), i }))
    .filter((t) => t.symbol && /^\d{4}-\d{2}-\d{2}$/.test(t.date))
    .sort((a, b) => a.date.localeCompare(b.date) || ORDER[a.kind] - ORDER[b.kind] || a.i - b.i);

  const books = new Map<string, { units: number; cost: number }>();
  const sales: Sale[] = [];
  const oversold: GainsResult["oversold"] = [];

  for (const t of trades) {
    const book = books.get(t.symbol) ?? { units: 0, cost: 0 };
    books.set(t.symbol, book);
    const amount = Math.abs(t.amount);
    const fee = Math.abs(t.fee);
    const units = Math.abs(t.units);
    if (t.kind === "buy") {
      book.units += units;
      book.cost += amount + fee;
    } else if (t.kind === "roc") {
      book.cost -= amount;
      if (book.cost < 0) {
        const gain = round2(-book.cost);
        book.cost = 0;
        sales.push({ date: t.date, symbol: t.symbol, units: 0, proceeds: gain, fee: 0, acb: 0, gain, unitsLeft: book.units, acbPerUnitLeft: 0, superficial: false, fromNegativeAcb: true });
      }
    } else {
      if (units <= 0 || units > book.units + 1e-6) {
        oversold.push({ date: t.date, symbol: t.symbol });
        continue;
      }
      const acb = book.units > 0 ? (book.cost * units) / book.units : 0;
      book.units -= units;
      book.cost -= acb;
      if (book.units < 1e-6) { book.units = 0; book.cost = 0; }
      const gain = round2(amount - fee - acb);
      sales.push({
        date: t.date,
        symbol: t.symbol,
        units,
        proceeds: round2(amount),
        fee: round2(fee),
        acb: round2(acb),
        gain,
        unitsLeft: book.units,
        acbPerUnitLeft: book.units > 0 ? book.cost / book.units : 0,
        superficial: false,
      });
    }
  }

  for (const s of sales) {
    if (s.gain >= 0 || s.fromNegativeAcb) continue;
    s.superficial = isSuperficial(trades, s);
  }

  const holdings: Holding[] = [...books.entries()]
    .filter(([, b]) => b.units > 0)
    .map(([symbol, b]) => ({ symbol, units: b.units, acb: round2(b.cost), acbPerUnit: b.cost / b.units }))
    .sort((a, b) => a.symbol.localeCompare(b.symbol));

  const byYear = new Map<number, YearTotal>();
  for (const s of sales) {
    const year = Number(s.date.slice(0, 4));
    const y = byYear.get(year) ?? { year, gains: 0, losses: 0, net: 0, taxable: 0, superficialCount: 0 };
    byYear.set(year, y);
    if (s.gain >= 0) y.gains += s.gain;
    else y.losses += -s.gain;
    if (s.superficial) y.superficialCount += 1;
  }
  const years = [...byYear.values()]
    .map((y) => {
      const net = round2(y.gains - y.losses);
      return { ...y, gains: round2(y.gains), losses: round2(y.losses), net, taxable: round2(Math.max(0, net) * INCLUSION_RATE) };
    })
    .sort((a, b) => b.year - a.year);

  return { sales, holdings, years, oversold };
}

/** CRA's test: same property bought 30 days before or after the sale, and still held on day 30 after. */
function isSuperficial(trades: (Trade & { i: number })[], sale: Sale): boolean {
  const day = dayNumber(sale.date);
  const same = trades.filter((t) => t.symbol === sale.symbol);
  const boughtNearby = same.some((t) => t.kind === "buy" && Math.abs(dayNumber(t.date) - day) <= SUPERFICIAL_DAYS);
  if (!boughtNearby) return false;
  let held = 0;
  for (const t of same) {
    if (dayNumber(t.date) > day + SUPERFICIAL_DAYS) break;
    if (t.kind === "buy") held += Math.abs(t.units);
    else if (t.kind === "sell") held -= Math.abs(t.units);
  }
  return held > 1e-6;
}

// ---------------------------------------------------------------------------
// Reading a brokerage export

export interface TradeParse {
  trades: Trade[];
  /** Rows in another currency, which need converting to dollars first. */
  foreign: number;
  /** Dividends, deposits, fees and other rows that aren't a buy, sale or return of capital. */
  skipped: number;
  /** Rows Anna couldn't read. */
  unreadable: number;
  /** No header row with a date, an action and a symbol. */
  noHeader: boolean;
}

/** Anna's own layout, offered as a template. */
export const TEMPLATE_CSV = [
  "date,action,symbol,units,amount,fee",
  "2026-01-15,buy,XEQT,100,3000,0",
  "2026-06-10,sell,XEQT,40,1350,0",
].join("\n");

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z#]/g, "");

const COLUMNS: Record<string, string[]> = {
  date: ["tradedate", "transactiondate", "date", "datedetransaction", "dateoperation", "datedelopération", "settlementdate", "datedereglement"],
  action: ["action", "transaction", "transactiontype", "type", "activitytype", "activity", "typedetransaction", "operation"],
  symbol: ["symbol", "ticker", "symbole", "security", "titre", "securitysymbol"],
  units: ["quantity", "units", "shares", "qty", "quantite", "unites", "nombre"],
  price: ["price", "prix", "unitprice", "prixunitaire"],
  amount: ["grossamount", "amount", "value", "montant", "montantbrut", "netamount", "montantnet", "total"],
  fee: ["commission", "commissions", "fee", "fees", "frais"],
  currency: ["currency", "devise", "monnaie"],
};

function findColumns(header: string[]): Record<string, number> {
  const keys = header.map(norm);
  const found: Record<string, number> = {};
  for (const [field, names] of Object.entries(COLUMNS)) {
    // Earlier names win: "trade date" over "settlement date", "gross amount" over "net amount".
    for (const name of names) {
      const i = keys.indexOf(norm(name));
      if (i >= 0 && !Object.values(found).includes(i)) { found[field] = i; break; }
    }
  }
  return found;
}

/** Reads buy, sell and return-of-capital words in English and French; null for anything else. */
export function readAction(raw: string): TradeKind | null {
  const s = norm(raw);
  if (!s) return null;
  if (/returnofcapital|^roc$|remboursementdecapital|rembdecapital/.test(s)) return "roc";
  if (/^(buy|bought|purchase|achat|acheter|reinvest|reinvestment|drip|reinvestissement|dividendreinvestment)/.test(s)) return "buy";
  if (/^(sell|sold|sale|vente|vendre|disposition)/.test(s)) return "sell";
  return null;
}

/** Reads a brokerage CSV export into trades: needs a header row with a date, an action and a symbol. */
export function parseTrades(text: string): TradeParse {
  const rows = splitCsv(text);
  const out: TradeParse = { trades: [], foreign: 0, skipped: 0, unreadable: 0, noHeader: false };
  const headerAt = rows.findIndex((r) => {
    const c = findColumns(r);
    return c.date !== undefined && c.action !== undefined && c.symbol !== undefined;
  });
  if (headerAt < 0) return { ...out, noHeader: true };
  const col = findColumns(rows[headerAt]);
  const body = rows.slice(headerAt + 1);
  const dayFirst = body.some((r) => /^(1[3-9]|2\d|3[01])[/-]\d{1,2}[/-]\d{4}$/.test(r[col.date] ?? ""));

  for (const r of body.slice(0, MAX_TRADES)) {
    const kind = readAction(r[col.action] ?? "");
    if (!kind) { out.skipped += 1; continue; }
    const currency = col.currency !== undefined ? (r[col.currency] ?? "").trim().toUpperCase() : "";
    if (currency && currency !== "CAD" && currency !== "$CA") { out.foreign += 1; continue; }
    const date = readDate(r[col.date] ?? "", dayFirst);
    const symbol = (r[col.symbol] ?? "").trim().toUpperCase();
    const units = col.units !== undefined ? Math.abs(readAmount(r[col.units] ?? "") ?? NaN) : NaN;
    const price = col.price !== undefined ? readAmount(r[col.price] ?? "") : null;
    let amount = col.amount !== undefined ? readAmount(r[col.amount] ?? "") : null;
    if (amount === null && price !== null && Number.isFinite(units)) amount = units * price;
    const fee = col.fee !== undefined ? Math.abs(readAmount(r[col.fee] ?? "") ?? 0) : 0;
    const needsUnits = kind !== "roc";
    if (!date || !symbol || amount === null || (needsUnits && !(units > 0))) { out.unreadable += 1; continue; }
    let gross = Math.abs(amount);
    // A net amount already has the commission in it: a buy's net is cost plus fee, a sale's is proceeds less fee.
    if (col.amount !== undefined && /net/.test(norm(rows[headerAt][col.amount] ?? "")) && fee > 0) {
      gross = kind === "buy" ? gross - fee : gross + fee;
    }
    out.trades.push({ date, symbol, kind, units: needsUnits ? units : 0, amount: gross, fee });
  }
  return out;
}
