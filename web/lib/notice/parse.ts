/**
 * Reads a CRA notice of assessment (idea 41, approved by Dimitri Dec 22, 2026): the person downloads it
 * from their CRA account and Anna reads it in the browser. There is no CRA connection: CRA's Auto-fill
 * My Return works only inside certified tax software.
 *
 * What a notice shows, from CRA's "Notices of assessment - NOA or NOR" (modified 2025-07-09, read Dec 22,
 * 2026, https://www.canada.ca/en/services/taxes/income-tax/personal-income-tax/after-you-file/noa-nor.html):
 * notice details (the last 4 digits of the SIN, the tax year, the date issued), the NETFILE access code,
 * an account summary ("Refund:", "Amount due:" or "Balance: Nil"), a tax assessment summary of key line
 * numbers and amounts, and the RRSP deduction limit and available contribution room statement: the
 * deduction limit for the next year, unused RRSP contributions, and available contribution room (the limit
 * minus unused contributions). CRA's "What to do with unused RRSP, PRPP or SPP contributions" (read Dec 22,
 * 2026) names the line "Unused RRSP contributions previously reported and available to deduct for YEAR".
 *
 * Privacy: `redactNotice` runs first and removes the SIN (whole or masked), the access code and any long
 * digit run that could be an account number. Only the figures below are kept; the text never is.
 */
import { cleanMessage, firstChars } from "../security/text";

/** The most text Anna reads from one notice (a notice is a few pages). */
export const MAX_NOTICE_CHARS = 60_000;
/** The biggest notice file Anna reads. */
export const MAX_NOTICE_BYTES = 5 * 1024 * 1024;

export type NoticeResult = "refund" | "due" | "nil" | "";

export interface NoticeFacts {
  /** The tax year assessed, or null when the notice doesn't say. */
  taxYear: number | null;
  /** The year the RRSP deduction limit is for (the tax year plus one). */
  limitYear: number | null;
  rrspLimit: number | null;
  unusedRrsp: number | null;
  availableRoom: number | null;
  result: NoticeResult;
  /** The refund or the amount due; 0 for nil. */
  resultAmount: number | null;
  /** Line numbers in the tax assessment summary and their amounts. */
  lines: Record<string, number>;
}

const REMOVED = "[removed]";

/**
 * Removes what must never be read, kept, logged or sent: the SIN (whole, spaced or masked, and the line
 * that labels it), the NETFILE access code, and any run of six or more digits (account, transit or
 * reference numbers). Then cleans the text with the shared cleaner, keeping lines.
 */
export function redactNotice(raw: string): string {
  const text = cleanMessage(firstChars(typeof raw === "string" ? raw : "", MAX_NOTICE_CHARS));
  return text
    .split("\n")
    .map((line) =>
      /social insurance|\bSIN\b|\bNAS\b|assurance sociale|access code|code d'accès|code d’accès|account number|numéro de compte|transit|institution number/i.test(line)
        ? REMOVED
        : line,
    )
    .join("\n")
    // Masked or partial SINs: XXX XX1 234, ***-**-1234, •••••1234.
    .replace(/[X*•]{2,}[X*•\d \t-]{2,}\d{2,}/gi, REMOVED)
    // Whole SINs with spaces or dashes: 123 456 789, 123-456-789.
    .replace(/\b\d{3}[ -]\d{3}[ -]\d{3}\b/g, REMOVED)
    // Bank transit-institution style numbers: 12345-003.
    .replace(/\b\d{5}-\d{3}\b/g, REMOVED)
    // Any long digit run: an account number or a SIN typed without spaces.
    .replace(/\d{6,}/g, REMOVED)
    // The 8-character NETFILE access code: letters and digits mixed.
    .replace(/\b(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{8}\b/g, REMOVED);
}

// A money amount as a notice prints it: $27,830.00, 27,830.00, 27 830,00 $, $1,250. A plain number
// like a year or a line number is never one, because it has neither cents nor a dollar sign.
const SEP = "[,\\u00a0\\u202f ]";
const AMOUNT = new RegExp(
  `(-?\\$\\s*\\d{1,3}(?:${SEP}\\d{3})*(?:[.,]\\d{2})?|-?\\d{1,3}(?:${SEP}\\d{3})*[.,]\\d{2}(?:\\s*\\$)?|-?\\d{1,3}(?:${SEP}\\d{3})*\\s*\\$)(?!\\d)`,
  "g",
);

/** Turns a printed amount into a number: English or French separators, with or without $. */
export function parseAmount(s: string): number | null {
  let t = s.replace(/[$\s\u00a0\u202f]/g, "");
  const negative = t.startsWith("-");
  t = t.replace(/^-/, "");
  if (/,\d{2}$/.test(t) && !t.includes(".")) t = t.replace(/,(\d{2})$/, ".$1");
  t = t.replace(/,/g, "");
  const n = Number(t);
  if (!Number.isFinite(n)) return null;
  return Math.round((negative ? -n : n) * 100) / 100;
}

/** The first amount within the next few lines after `from`. */
function amountAfter(text: string, from: number, reach = 160): number | null {
  const window = text.slice(from, from + reach);
  AMOUNT.lastIndex = 0;
  const m = AMOUNT.exec(window);
  return m ? parseAmount(m[1]) : null;
}

/** For a label that names a year, the amount after the label with the latest year. */
function latestByYear(text: string, label: RegExp): { year: number; amount: number } | null {
  let best: { year: number; amount: number } | null = null;
  for (const m of text.matchAll(label)) {
    const year = Number(m[1]);
    if (!(year >= 2000 && year <= 2100)) continue;
    const amount = amountAfter(text, (m.index ?? 0) + m[0].length);
    if (amount === null) continue;
    if (!best || year >= best.year) best = { year, amount };
  }
  return best;
}

const LIMIT = /(?:RRSP deduction limit|plafond de d[ée]duction (?:au titre )?des REER)[^\n$]{0,40}?(?:for|pour(?: l'ann[ée]e)?|de)\s*(\d{4})/gi;
const LIMIT_YEAR_FIRST = /(?:your\s+)?(\d{4})\s+RRSP deduction limit/gi;
const UNUSED = /(?:unused RRSP[^\n]{0,80}?|cotisations? (?:[àa] un REER )?inutilis[ée]es[^\n]{0,80}?)(?:for|pour(?: l'ann[ée]e)?|en)\s*(\d{4})/gi;
const ROOM = /(?:available contribution room|droits de cotisation (?:disponibles|inutilis[ée]s))[^\n$]{0,20}?(?:for|pour(?: l'ann[ée]e)?|en)\s*(\d{4})/gi;

/** Reads the figures off a notice's text. Redacts first; the text itself is never kept. */
export function parseNotice(raw: string): NoticeFacts {
  const text = redactNotice(raw);

  const limit = latestByYear(text, LIMIT) ?? latestByYear(text, LIMIT_YEAR_FIRST);
  const unused = latestByYear(text, UNUSED);
  const room = latestByYear(text, ROOM);

  const yearMatch = text.match(/(?:tax year|ann[ée]e d'imposition|ann[ée]e d’imposition)\s*:?\s*(\d{4})/i) ?? text.match(/notice of (?:re)?assessment[^\n]{0,30}?(?:for|-)\s*(\d{4})/i);
  const statedYear = yearMatch ? Number(yearMatch[1]) : null;
  const taxYear = statedYear ?? (limit ? limit.year - 1 : null);

  let result: NoticeResult = "";
  let resultAmount: number | null = null;
  const refund = text.match(/\b(?:Refund|Remboursement|Direct deposit|D[ée]p[ôo]t direct)\s*:?/i);
  const due = text.match(/\b(?:Amount due|Balance due|Montant d[ûu]|Solde d[ûu])\s*:?/i);
  if (/\b(?:Balance|Solde)\s*:\s*(?:Nil|Nul|N[ée]ant)\b/i.test(text)) {
    result = "nil";
    resultAmount = 0;
  } else if (refund && (resultAmount = amountAfter(text, (refund.index ?? 0) + refund[0].length, 60)) !== null) {
    result = "refund";
  } else if (due && (resultAmount = amountAfter(text, (due.index ?? 0) + due[0].length, 60)) !== null) {
    result = "due";
  }

  // Tax assessment summary: a five-digit line number, then its amount on the same line.
  const lines: Record<string, number> = {};
  for (const m of text.matchAll(/(?:^|[\s(])(?:line\s*|ligne\s*)?([1-4]\d{4})\b([^\n]*)/gim)) {
    const code = m[1];
    if (Number(code) < 10000 || Number(code) > 48600) continue;
    AMOUNT.lastIndex = 0;
    const a = AMOUNT.exec(m[2]);
    const amount = a ? parseAmount(a[1]) : null;
    if (amount !== null && !(code in lines)) lines[code] = amount;
  }

  return {
    taxYear,
    limitYear: limit?.year ?? null,
    rrspLimit: limit?.amount ?? null,
    unusedRrsp: unused?.amount ?? null,
    availableRoom: room?.amount ?? (limit && unused ? Math.max(0, limit.amount - unused.amount) : null),
    result,
    resultAmount,
    lines,
  };
}

/** True when the text held at least one figure Anna can use. */
export function foundAnything(f: NoticeFacts): boolean {
  return f.rrspLimit !== null || f.unusedRrsp !== null || f.result !== "" || Object.keys(f.lines).length > 0;
}
