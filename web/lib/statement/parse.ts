/**
 * Statement upload (backlog 11): sort a bank or card statement file into
 * Anna's spending categories, in the browser. The file is read here and never
 * sent anywhere or kept; only the monthly totals the person chooses to use
 * are saved, to the shared profile's everyday spending.
 *
 * Banks export CSV in different shapes (with or without a header, one amount
 * column or separate debit and credit columns, purchases as negative or
 * positive numbers), so the reader looks for a date, a description and the
 * spending amount in each row rather than expecting one layout.
 */
import { SPEND_CATEGORIES, type MonthlySpend, type SpendCategory } from "../cards/engine";
import { cleanText } from "../security/text";

export const MAX_FILE_BYTES = 2_000_000;
export const MAX_ROWS = 5000;
export const MAX_MERCHANTS = 60;

export interface Transaction {
  /** YYYY-MM-DD */
  date: string;
  description: string;
  /** Money spent, always positive. */
  amount: number;
}

export interface ParseResult {
  transactions: Transaction[];
  /** Payments, transfers, cash withdrawals and refunds left out of spending. */
  skipped: number;
  /** Rows Anna couldn't read. */
  unreadable: number;
}

/** Splits CSV text into rows of cells, honouring quotes. Picks "," or ";" by the first line. */
export function splitCsv(text: string): string[][] {
  const clean = text.replace(/^﻿/, "");
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? "";
  const delim = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (quoted) {
      if (c === '"' && clean[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === delim) { row.push(cell.trim()); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && clean[i + 1] === "\n") i++;
      row.push(cell.trim());
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
      cell = "";
      if (rows.length > MAX_ROWS) break;
    } else cell += c;
  }
  row.push(cell.trim());
  if (row.some((x) => x !== "")) rows.push(row);
  return rows.slice(0, MAX_ROWS + 1);
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
  janv: 1, fevr: 2, févr: 2, mars: 3, avr: 4, mai: 5, juin: 6, juil: 7, aout: 8, août: 8, sept: 9, déc: 12,
  january: 1, february: 2, march: 3, april: 4, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  janvier: 1, fevrier: 2, février: 2, avril: 4, juillet: 7, septembre: 9, octobre: 10, novembre: 11, decembre: 12, décembre: 12,
};

const pad = (n: number) => String(n).padStart(2, "0");
const valid = (y: number, m: number, d: number) => y >= 2000 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31;

/**
 * Reads the common statement date shapes; returns YYYY-MM-DD or null.
 * Slashed dates are read month first, as most Canadian bank exports do,
 * unless dayFirst is set (French-language exports write 03/11/2026 for
 * November 3); parseStatement sets it when the file shows a day above 12.
 */
export function readDate(raw: string, dayFirst = false): string | null {
  const s = raw.trim().toLowerCase();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    return valid(y, mo, d) ? `${y}-${pad(mo)}-${pad(d)}` : null;
  }
  m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (m) {
    let [mo, d] = dayFirst ? [Number(m[2]), Number(m[1])] : [Number(m[1]), Number(m[2])];
    const y = Number(m[3]);
    if (mo > 12 && d <= 12) [mo, d] = [d, mo];
    return valid(y, mo, d) ? `${y}-${pad(mo)}-${pad(d)}` : null;
  }
  m = s.match(/^(\d{1,2})[\s-]([a-zéû]{3,9})\.?[\s-,]*(\d{4})$/) ?? null;
  if (m && MONTHS[m[2]]) {
    const [d, mo, y] = [Number(m[1]), MONTHS[m[2]], Number(m[3])];
    return valid(y, mo, d) ? `${y}-${pad(mo)}-${pad(d)}` : null;
  }
  m = s.match(/^([a-zéû]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})$/);
  if (m && MONTHS[m[1]]) {
    const [mo, d, y] = [MONTHS[m[1]], Number(m[2]), Number(m[3])];
    return valid(y, mo, d) ? `${y}-${pad(mo)}-${pad(d)}` : null;
  }
  return null;
}

/** Reads "1,234.56", "-45.10", "(45.10)", "45,10 $" (French) and "$45.10"; null if it isn't a number. */
export function readAmount(raw: string): number | null {
  let s = raw.trim().replace(/\u2212/g, "-").replace(/[$\s ]|CAD/gi, "");
  if (s === "") return null;
  let negative = false;
  if (/^\(.*\)$/.test(s)) { negative = true; s = s.slice(1, -1); }
  if (s.startsWith("-")) { negative = true; s = s.slice(1); }
  if (s.endsWith("-")) { negative = true; s = s.slice(0, -1); }
  if (/^\d{1,3}(\.\d{3})*,\d{1,2}$/.test(s) || /^\d+,\d{1,2}$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else s = s.replace(/,/g, "");
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return negative ? -n : n;
}

/** Transfers, card payments, cash and refunds: money moving, not spending. */
const NOT_SPENDING = /\b(payment|paiement|pymt|transfer|virement|e-?transfer|interac e|atm|guichet|retrait|withdrawal|deposit|dépôt|depot|refund|remboursement|payroll|paie|salaire|interest|intérêt)\b/i;

type Columns = { date: number; description: number[]; amount: number | null; debit: number | null; credit: number | null };

function findColumns(header: string[]): Columns | null {
  const h = header.map((x) => x.toLowerCase());
  const find = (re: RegExp) => h.findIndex((x) => re.test(x));
  const date = find(/date/);
  if (date < 0) return null;
  const debit = find(/debit|débit|withdraw|retrait|spent|dépense/);
  const credit = find(/credit|crédit|deposit|dépôt|depot/);
  let amount = find(/^(cad\$?|amount|montant|transaction amount|montant \(\$\))$/);
  if (amount < 0) amount = find(/amount|montant|cad/);
  const description = h
    .map((x, i) => ((/desc|merchant|marchand|payee|détail|detail|libell|name/.test(x) || /^transaction$/.test(x)) && i !== date && i !== amount ? i : -1))
    .filter((i) => i >= 0);
  return {
    date,
    description,
    amount: debit >= 0 ? null : amount >= 0 ? amount : null,
    debit: debit >= 0 ? debit : null,
    credit: credit >= 0 && debit >= 0 ? credit : null,
  };
}

/**
 * Reads statement rows into spending transactions. With a single amount
 * column, purchases are whichever sign most rows have (chequing exports show
 * them as negative, many card exports as positive).
 */
export function parseStatement(text: string): ParseResult {
  const rows = splitCsv(text);
  if (rows.length === 0) return { transactions: [], skipped: 0, unreadable: 0 };
  // Day first when any slashed date in the file has a first number above 12 (13/11/2026).
  const dayFirst = rows.slice(0, MAX_ROWS).some((r) =>
    r.some((c) => {
      const m = c.trim().match(/^(\d{1,2})[/-](\d{1,2})[/-]\d{4}$/);
      return m !== null && Number(m[1]) > 12 && Number(m[2]) <= 12;
    }),
  );
  const readDay = (c: string) => readDate(c, dayFirst);
  const header = rows[0].some((c) => readDate(c) !== null) ? null : findColumns(rows[0]);
  const body = header ? rows.slice(1) : rows;

  type Raw = { date: string; description: string; value: number; split: boolean };
  const raw: Raw[] = [];
  let unreadable = 0;
  for (const r of body) {
    let date: string | null = null;
    let description = "";
    let value: number | null = null;
    let split = false;
    if (header) {
      date = readDay(r[header.date] ?? "");
      description = (header.description.length ? header.description.map((i) => r[i] ?? "") : r.filter((c, i) => i !== header.date && readAmount(c) === null))
        .filter(Boolean)
        .join(" ");
      if (header.debit !== null) {
        const d = readAmount(r[header.debit] ?? "");
        const c = header.credit !== null ? readAmount(r[header.credit] ?? "") : null;
        split = true;
        value = d !== null && d !== 0 ? Math.abs(d) : c !== null && c !== 0 ? -Math.abs(c) : null;
      } else if (header.amount !== null) value = readAmount(r[header.amount] ?? "");
    } else {
      // No header: the first date is the date, the longest text is the description,
      // and the first number after it is the amount (a second number is often the balance).
      const di = r.findIndex((c) => readDay(c) !== null);
      date = di >= 0 ? readDay(r[di]) : null;
      const texts = r.map((c, i) => ({ c, i })).filter(({ c, i }) => i !== di && c !== "" && readAmount(c) === null && readDate(c) === null);
      const best = texts.sort((a, b) => b.c.length - a.c.length)[0];
      description = best?.c ?? "";
      const nums = r.map((c, i) => ({ v: readAmount(c), i })).filter((x) => x.v !== null && x.i !== di);
      // TD-style rows: date, description, debit, credit, balance with one of debit or credit empty.
      if (r.length >= 5 && nums.length >= 1) {
        const after = r.slice((best?.i ?? di) + 1);
        const d = readAmount(after[0] ?? "");
        const c = readAmount(after[1] ?? "");
        if (d !== null || c !== null) {
          split = true;
          value = d !== null && d !== 0 ? Math.abs(d) : c !== null && c !== 0 ? -Math.abs(c) : null;
        }
      }
      if (!split) value = nums[0]?.v ?? null;
    }
    if (!date || value === null || value === 0 || description === "") { unreadable++; continue; }
    raw.push({ date, description: description.replace(/\s+/g, " ").slice(0, 120), value, split });
  }

  const single = raw.filter((x) => !x.split);
  const negatives = single.filter((x) => x.value < 0).length;
  const spendIsNegative = negatives > single.length / 2;

  const transactions: Transaction[] = [];
  let skipped = 0;
  for (const x of raw) {
    const spent = x.split ? x.value : spendIsNegative ? -x.value : x.value;
    if (spent <= 0 || NOT_SPENDING.test(x.description)) { skipped++; continue; }
    transactions.push({ date: x.date, description: x.description, amount: Math.round(spent * 100) / 100 });
  }
  return { transactions, skipped, unreadable };
}

/** Merchant keywords, checked in this order (gas bars before bars, food delivery before rides for "Uber Eats"). */
const RULES: [SpendCategory, RegExp][] = [
  ["gas", /petro-?can|\bshell\b|\besso\b|ultramar|husky|pioneer|irving|chevron|\bmobil\b|canadian tire gas|gas bar|essence|crevier|sonic\b|olco|fas gas|petro-?t/i],
  ["dining", /uber ?eats|doordash|skip ?the ?dishes|restaurant|resto|mcdonald|tim horton|starbucks|second cup|a&w|subway|pizza|sushi|burger|cafe|café|coffee|bistro|brasserie|\bpub\b|\bbar\b|grill|taco|poulet|chicken|\bdeli\b|boulangerie|bakery|harvey|wendy|kfc|dairy queen|freshii|chipotle|mary brown|st-hubert|benny|\bcora\b|boston pizza|east side mario|the keg|montana/i],
  ["grocery", /\bmetro\b|\biga\b|loblaw|sobeys|provigo|\bmaxi\b|super ?c\b|no ?frills|food basics|farm boy|save-?on|t ?& ?t|freshco|zehrs|valu-?mart|your independent|superstore|safeway|thrifty|longos|fortinos|adonis|marché|marche|epicerie|épicerie|grocer|whole foods|walmart supercentre|costco|giant tiger|food ?land|co-?op food|sobey/i],
  ["transit", /\bstm\b|\bttc\b|presto|opus|\buber\b|lyft|go transit|translink|compass card|oc transpo|\bexo\b|via rail|bixi|parking|stationnement|impark|indigo|green p|calgary transit|\bets\b|metrolinx|communauto|taxi/i],
  ["pharmacy", /pharma|shoppers drug|jean coutu|rexall|london drugs|uniprix|familiprix|brunet|proxim|drug ?mart|drugstore/i],
  ["streaming", /netflix|spotify|disney|crave|prime video|youtube|apple\.com\/bill|apple music|deezer|tidal|paramount|audible|sirius/i],
  ["utilities", /hydro|\bbell\b|bell canada|rogers|videotron|vidéotron|telus|fido|koodo|enbridge|fortis|virgin plus|freedom mobile|chatr|public mobile|eastlink|cogeco|sasktel|epcor|atco|toronto hydro|alectra|energir|énergir|nova scotia power|nb power|manitoba hydro/i],
  ["flights", /air canada|westjet|porter air|air transat|flair|swoop|lynx air|airline|aéroport|airport|united air|delta air|american air/i],
  ["hotels", /hotel|hôtel|marriott|hilton|hyatt|airbnb|booking\.com|best western|holiday inn|fairmont|motel|auberge|\binn\b/i],
  ["entertainment", /cineplex|cinema|cinéma|ticketmaster|theatre|théâtre|concert|museum|musée|bowling|golf|\bski\b|steam|playstation|xbox|nintendo|evenko|livenation/i],
  ["online", /amazon|amzn|ebay|etsy|aliexpress|temu|shein|paypal|wayfair|best buy|bestbuy|indigo\.ca|apple\.com(?!\/bill)/i],
];

export function categorize(description: string): SpendCategory {
  for (const [cat, re] of RULES) if (re.test(description)) return cat;
  return "other";
}

/** A merchant name for grouping: digits, store numbers and extra spaces removed. */
export function merchantKey(description: string): string {
  const key = description
    .toUpperCase()
    .replace(/#\s*\d+|\b\d{3,}\b|\*+\S*/g, " ")
    .replace(/\b(QC|ON|BC|AB|MB|SK|NS|NB|PE|NL|CA|CAN)\b\s*$/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleanText(key, 40);
}

export interface Merchant {
  key: string;
  total: number;
  count: number;
  category: SpendCategory;
}

export interface StatementSummary {
  merchants: Merchant[];
  /** First and last dates, YYYY-MM-DD. */
  from: string;
  to: string;
  /** How many months the file covers, at least 1. */
  months: number;
  total: number;
}

/** Groups spending by merchant, biggest first; small merchants past the limit are kept together under "other". */
export function summarize(transactions: Transaction[], overrides: Record<string, SpendCategory> = {}): StatementSummary | null {
  if (transactions.length === 0) return null;
  const by = new Map<string, Merchant>();
  for (const t of transactions) {
    const key = merchantKey(t.description) || "?";
    const m = by.get(key) ?? { key, total: 0, count: 0, category: categorize(t.description) };
    m.total += t.amount;
    m.count += 1;
    by.set(key, m);
  }
  const all = [...by.values()].map((m) => ({ ...m, total: Math.round(m.total * 100) / 100, category: overrides[m.key] ?? m.category }));
  all.sort((a, b) => b.total - a.total);
  let merchants = all;
  if (all.length > MAX_MERCHANTS) {
    const rest = all.slice(MAX_MERCHANTS - 1);
    const restTotal = Math.round(rest.reduce((s, m) => s + m.total, 0) * 100) / 100;
    merchants = [
      ...all.slice(0, MAX_MERCHANTS - 1),
      { key: "…", total: restTotal, count: rest.reduce((s, m) => s + m.count, 0), category: overrides["…"] ?? "other" },
    ];
  }
  const dates = transactions.map((t) => t.date).sort();
  const from = dates[0];
  const to = dates[dates.length - 1];
  const days = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000 + 1;
  const months = Math.max(1, Math.round((days / 30.44) * 10) / 10);
  const total = Math.round(transactions.reduce((s, t) => s + t.amount, 0) * 100) / 100;
  return { merchants, from, to, months, total };
}

/** Monthly spending by category, rounded to the dollar, ready for the shared profile. */
export function monthlyByCategory(summary: StatementSummary): MonthlySpend {
  const sums: Partial<Record<SpendCategory, number>> = {};
  for (const m of summary.merchants) sums[m.category] = (sums[m.category] ?? 0) + m.total;
  const out: MonthlySpend = {};
  for (const c of SPEND_CATEGORIES) {
    const v = Math.round((sums[c] ?? 0) / summary.months);
    if (v > 0) out[c] = v;
  }
  return out;
}

/** How many merchant category choices are remembered between statements. */
export const MAX_REMEMBERED = 100;

/** A merchant name as remembered: what merchantKey makes, never the "other merchants" row. */
// A key must already be clean text (no invisible characters or half emoji), so a saved profile never holds one the database refuses.
export const isRememberableMerchant = (key: string) => key.length > 0 && key.length <= 160 && key !== "…" && key !== "?" && !/[<>]/.test(key) && cleanText(key, 40) === key;

/**
 * The category choices to keep after a statement is applied: earlier ones,
 * updated by this statement's, newest last, at most MAX_REMEMBERED.
 */
export function rememberCategories(
  existing: Record<string, SpendCategory>,
  changes: Record<string, SpendCategory>,
  max = MAX_REMEMBERED,
): Record<string, SpendCategory> {
  const merged = new Map<string, SpendCategory>();
  for (const [k, v] of Object.entries(existing)) if (isRememberableMerchant(k) && SPEND_CATEGORIES.includes(v)) merged.set(k, v);
  for (const [k, v] of Object.entries(changes)) {
    if (!isRememberableMerchant(k) || !SPEND_CATEGORIES.includes(v)) continue;
    merged.delete(k);
    merged.set(k, v);
  }
  return Object.fromEntries([...merged].slice(-max));
}

/**
 * OFX and QFX (Quicken) files, which many Canadian banks offer beside CSV.
 * OFX 1 is SGML where leaf tags like <TRNAMT> aren't closed; OFX 2 is XML.
 * Both list each transaction in a <STMTTRN> block, with amounts signed from
 * the account holder's side: money out is negative, for bank accounts and
 * cards alike.
 */
export function isOfx(text: string): boolean {
  return /OFXHEADER|<OFX>/i.test(text.slice(0, 4000));
}

/** Transaction types that aren't spending: cash, pay, interest and transfers. */
const OFX_NOT_SPENDING = /^(ATM|CASH|XFER|CREDIT|DEP|DIRECTDEP|INT|DIV)$/i;

const decodeEntities = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");

/** One field of a transaction block, closed or not. */
function ofxField(block: string, tag: string): string {
  const m = new RegExp(`<${tag}>([^<\\r\\n]*)`, "i").exec(block);
  return m ? decodeEntities(m[1].trim()) : "";
}

export function parseOfx(text: string): ParseResult {
  const blocks = text.match(/<STMTTRN>[\s\S]*?<\/STMTTRN>/gi) ?? [];
  const transactions: Transaction[] = [];
  let skipped = 0;
  let unreadable = 0;
  for (const block of blocks.slice(0, MAX_ROWS)) {
    const d = /^(\d{4})(\d{2})(\d{2})/.exec(ofxField(block, "DTPOSTED"));
    const date = d ? readDate(`${d[1]}-${d[2]}-${d[3]}`) : null;
    const value = readAmount(ofxField(block, "TRNAMT"));
    const description = (ofxField(block, "NAME") || ofxField(block, "MEMO")).replace(/\s+/g, " ").slice(0, 120);
    if (!date || value === null || value === 0 || description === "") { unreadable++; continue; }
    const spent = -value;
    if (spent <= 0 || OFX_NOT_SPENDING.test(ofxField(block, "TRNTYPE")) || NOT_SPENDING.test(description)) { skipped++; continue; }
    transactions.push({ date, description, amount: Math.round(spent * 100) / 100 });
  }
  return { transactions, skipped, unreadable };
}

/** Reads a statement export of either kind, chosen by what's in the file. */
export function parseStatementFile(text: string): ParseResult {
  return isOfx(text) ? parseOfx(text) : parseStatement(text);
}
