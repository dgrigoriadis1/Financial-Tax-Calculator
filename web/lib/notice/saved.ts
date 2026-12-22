/**
 * What the shared profile keeps from a notice of assessment (idea 41): the figures only, never the file,
 * the text, the SIN, the access code or any account number. The RRSP deduction limit itself goes to
 * `rrspRoom` and unused contributions to `guard.rrspIn`, where the savings room and the account guard
 * already read them; this keeps the rest, for the notice page and the credits list.
 */
import type { NoticeFacts, NoticeResult } from "./parse";

/** Lines kept from the tax assessment summary: income, tax and the credits Anna checks. */
export const KEPT_LINES = ["15000", "23600", "26000", "43500", "43700", "20800", "21200", "31260", "31900", "32300", "33099", "34900", "45300"] as const;

export interface SavedNotice {
  /** 0 until a notice is read. */
  taxYear: number;
  limitYear: number;
  rrspLimit: number;
  unusedRrsp: number;
  result: NoticeResult;
  resultAmount: number;
  lines: Partial<Record<(typeof KEPT_LINES)[number], number>>;
  /** YYYY-MM-DD the person used the notice. */
  readOn: string;
}

export const EMPTY_NOTICE: SavedNotice = { taxYear: 0, limitYear: 0, rrspLimit: 0, unusedRrsp: 0, result: "", resultAmount: 0, lines: {}, readOn: "" };

const MAX = 100_000_000;
const money = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n * 100) / 100, MAX) : 0;
};
const year = (v: unknown) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 2000 && n <= 2100 ? n : 0;
};

export function noticeToSave(f: NoticeFacts, today: string): SavedNotice {
  const lines: SavedNotice["lines"] = {};
  for (const k of KEPT_LINES) if (f.lines[k] !== undefined) lines[k] = money(f.lines[k]);
  return {
    taxYear: year(f.taxYear),
    limitYear: year(f.limitYear),
    rrspLimit: money(f.rrspLimit ?? 0),
    unusedRrsp: money(f.unusedRrsp ?? 0),
    result: f.result,
    resultAmount: money(f.resultAmount ?? 0),
    lines,
    readOn: /^\d{4}-\d{2}-\d{2}$/.test(today) ? today : "",
  };
}

export function parseSavedNotice(raw: unknown): SavedNotice {
  if (!raw || typeof raw !== "object") return EMPTY_NOTICE;
  const r = raw as Record<string, unknown>;
  const linesRaw = r.lines && typeof r.lines === "object" ? (r.lines as Record<string, unknown>) : {};
  const lines: SavedNotice["lines"] = {};
  for (const k of KEPT_LINES) if (linesRaw[k] !== undefined) lines[k] = money(linesRaw[k]);
  return {
    taxYear: year(r.taxYear),
    limitYear: year(r.limitYear),
    rrspLimit: money(r.rrspLimit),
    unusedRrsp: money(r.unusedRrsp),
    result: r.result === "refund" || r.result === "due" || r.result === "nil" ? r.result : "",
    resultAmount: money(r.resultAmount),
    lines,
    readOn: typeof r.readOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.readOn) ? r.readOn : "",
  };
}
