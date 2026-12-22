import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { foundAnything, parseAmount, parseNotice, redactNotice } from "../lib/notice/parse";
import { ascii85, contentText, pdfText, parseCMap } from "../lib/notice/pdf";
import { creditChecks, CREDIT_LINES } from "../lib/notice/credits";
import { EMPTY_NOTICE, noticeToSave, parseSavedNotice } from "../lib/notice/saved";
import { EMPTY_PROFILE, parseProfile } from "../lib/profile/schema";

import { FAKE_SIN, SAMPLE_NOTICE } from "./fixtures/notice-sample";

const FR_NOTICE = `Avis de cotisation
Numéro d'assurance sociale : XXX XX4 286
Année d'imposition : 2025
Remboursement : 1 234,56 $
Plafond de déduction au titre des REER pour 2026 24 450,00 $
Cotisations inutilisées à un REER déjà déclarées et disponibles pour 2026 1 200,00 $
Droits de cotisation disponibles pour 2026 23 250,00 $`;

describe("redactNotice", () => {
  it("removes the SIN, a masked SIN, the access code and account numbers", () => {
    const out = redactNotice(SAMPLE_NOTICE + "\nSIN 046454286\nyour number •••••4286\nnumber 123-456-789");
    expect(out).not.toContain("046 454 286");
    expect(out).not.toContain("046454286");
    expect(out).not.toContain("4286");
    expect(out).not.toContain("AB12CD34");
    expect(out).not.toContain("0012345678");
    expect(out).not.toContain("123-456-789");
    // Figures stay.
    expect(out).toContain("$24,450.00");
  });

  it("drops control and direction characters through the shared cleaner", () => {
    expect(redactNotice("Refund:\u202e $10.00\u0007")).toBe("Refund: $10.00");
  });
});

describe("parseAmount", () => {
  it("reads English and French amounts", () => {
    expect(parseAmount("$24,450.00")).toBe(24450);
    expect(parseAmount("24 450,00 $")).toBe(24450);
    expect(parseAmount("1\u00a0234,56\u00a0$")).toBe(1234.56);
    expect(parseAmount("$1,250")).toBe(1250);
  });
});

describe("parseNotice", () => {
  it("reads the RRSP statement, the result and the summary lines from an English notice", () => {
    const f = parseNotice(SAMPLE_NOTICE);
    expect(f.taxYear).toBe(2025);
    expect(f.limitYear).toBe(2026);
    expect(f.rrspLimit).toBe(24450);
    expect(f.unusedRrsp).toBe(1200);
    expect(f.availableRoom).toBe(23250);
    expect(f.result).toBe("refund");
    expect(f.resultAmount).toBe(1234.56);
    expect(f.lines).toMatchObject({ "15000": 65000, "31260": 1471, "21200": 820, "43500": 11400.25, "43700": 12634.81 });
    expect(foundAnything(f)).toBe(true);
  });

  it("never keeps the SIN in what it returns", () => {
    const json = JSON.stringify(parseNotice(SAMPLE_NOTICE));
    expect(json).not.toMatch(/046|454|286/);
    expect(json).not.toContain("AB12CD34");
  });

  it("reads a French notice", () => {
    const f = parseNotice(FR_NOTICE);
    expect(f.taxYear).toBe(2025);
    expect(f.rrspLimit).toBe(24450);
    expect(f.unusedRrsp).toBe(1200);
    expect(f.availableRoom).toBe(23250);
    expect(f.result).toBe("refund");
    expect(f.resultAmount).toBe(1234.56);
  });

  it("reads an amount due and a nil balance", () => {
    expect(parseNotice("Amount due: $310.40").result).toBe("due");
    expect(parseNotice("Amount due: $310.40").resultAmount).toBe(310.4);
    expect(parseNotice("Balance: Nil").result).toBe("nil");
  });

  it("works out available room when only the limit and unused contributions show", () => {
    const f = parseNotice("RRSP deduction limit for 2026 $10,000.00\nUnused RRSP contributions previously reported and available to deduct for 2026 $2,500.00");
    expect(f.availableRoom).toBe(7500);
    expect(f.taxYear).toBe(2025);
  });

  it("finds nothing in unrelated text", () => {
    expect(foundAnything(parseNotice("Hello, this is a grocery list for 2026."))).toBe(false);
  });
});

describe("credits", () => {
  const facts = parseNotice(SAMPLE_NOTICE);

  it("lists lines the notice shows, then lines the profile points to that it doesn't show", () => {
    const p = { ...EMPTY_PROFILE, income: 65000, studentLoanPayment: 120, taxReturn: { ...EMPTY_PROFILE.taxReturn, donations: 300, dues: 820 } };
    const c = creditChecks(facts, p);
    expect(c.filter((x) => x.shown !== null).map((x) => x.line)).toEqual(["21200", "31260"]);
    expect(c.filter((x) => x.shown === null).map((x) => [x.line, x.reason])).toEqual([
      ["20800", "unusedRrsp"],
      ["31900", "studentLoan"],
      ["34900", "donations"],
    ]);
    for (const x of c) expect(x.sourceUrl).toMatch(/^https:\/\/www\.canada\.ca\//);
  });

  it("points to the Canada workers benefit only when the benefits engine works one out", () => {
    const low = creditChecks({ lines: {}, unusedRrsp: null }, { ...EMPTY_PROFILE, income: 15000 });
    expect(low.map((x) => x.line)).toContain("45300");
    const high = creditChecks({ lines: {}, unusedRrsp: null }, { ...EMPTY_PROFILE, income: 90000 });
    expect(high.map((x) => x.line)).not.toContain("45300");
  });

  it("lists nothing for an empty profile and notice", () => {
    expect(creditChecks({ lines: {}, unusedRrsp: null }, EMPTY_PROFILE)).toEqual([]);
  });

  it("links every line to its CRA page", () => {
    for (const { source } of Object.values(CREDIT_LINES)) expect(source).toMatch(/^https:\/\/www\.canada\.ca\/en\/revenue-agency\//);
  });
});

describe("saved notice", () => {
  it("keeps figures only, and the profile reads them back", () => {
    const saved = noticeToSave(parseNotice(SAMPLE_NOTICE), "2026-12-22");
    expect(saved).toMatchObject({ taxYear: 2025, limitYear: 2026, rrspLimit: 24450, unusedRrsp: 1200, result: "refund", resultAmount: 1234.56, readOn: "2026-12-22" });
    expect(JSON.stringify(saved)).not.toMatch(/046|AB12CD34|0012345678/);
    expect(parseProfile({ notice: saved }).notice).toEqual(saved);
  });

  it("falls back to empty for anything malformed", () => {
    expect(parseSavedNotice("nope")).toEqual(EMPTY_NOTICE);
    expect(parseSavedNotice({ taxYear: "x", rrspLimit: -5, result: "maybe", lines: { "99999": 1, "15000": "12" } })).toEqual({ ...EMPTY_NOTICE, lines: { "15000": 12 } });
  });
});

// A tiny PDF built in the test, the way PDF writers lay one out.
function buildPdf(objects: { dict: string; stream?: Uint8Array | string }[]): Uint8Array {
  const enc = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  const parts: Uint8Array[] = [enc("%PDF-1.7\n")];
  objects.forEach((o, i) => {
    if (o.stream === undefined) parts.push(enc(`${i + 1} 0 obj\n${o.dict}\nendobj\n`));
    else {
      const data = typeof o.stream === "string" ? enc(o.stream) : o.stream;
      parts.push(enc(`${i + 1} 0 obj\n${o.dict.replace(">>", ` /Length ${data.length} >>`)}\nstream\n`), data, enc("\nendstream\nendobj\n"));
    }
  });
  parts.push(enc("trailer\n<< /Root 1 0 R >>\n%%EOF"));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) (out.set(p, at), (at += p.length));
  return out;
}

const escapePdf = (s: string) => s.replace(/[\\()]/g, (c) => `\\${c}`);

describe("pdfText", () => {
  it("reads lines from a plain text PDF", async () => {
    const lines = SAMPLE_NOTICE.split("\n");
    const content = `BT /F1 10 Tf 50 750 Td ${lines.map((l, i) => `${i ? "0 -12 Td " : ""}(${escapePdf(l)}) Tj`).join("\n")} ET`;
    const pdf = buildPdf([
      { dict: "<< /Type /Catalog /Pages 2 0 R >>" },
      { dict: "<< /Type /Pages /Kids [3 0 R] /Count 1 >>" },
      { dict: "<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>" },
      { dict: "<< >>", stream: deflateSync(Buffer.from(content, "latin1")) },
      { dict: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>" },
    ].map((o, i) => (i === 3 ? { dict: "<< /Filter /FlateDecode >>", stream: new Uint8Array(o.stream as Buffer) } : o)));
    const read = await pdfText(pdf);
    expect(read.readable).toBe(true);
    const f = parseNotice(read.text);
    expect(f.rrspLimit).toBe(24450);
    expect(f.unusedRrsp).toBe(1200);
    expect(f.result).toBe("refund");
    expect(f.lines["43700"]).toBe(12634.81);
    expect(JSON.stringify(f)).not.toMatch(/046|454 286/);
  });

  it("reads a subset font through its ToUnicode map (two-byte codes, TJ spacing)", async () => {
    // Glyph ids 1.. for each distinct character, as a subsetting PDF writer would number them.
    const text = "RRSP deduction limit for 2026 $24,450.00";
    const chars = [...new Set(text)];
    const code = (c: string) => (chars.indexOf(c) + 1).toString(16).padStart(4, "0");
    const words = text.split(" ");
    const tj = `[${words.map((w) => `<${[...w].map(code).join("")}>`).join(" -300 ")}] TJ`;
    const cmap = `/CIDInit /ProcSet findresource begin 12 dict begin begincmap
1 begincodespacerange <0000> <FFFF> endcodespacerange
${chars.length} beginbfchar
${chars.map((c) => `<${code(c)}> <${c.charCodeAt(0).toString(16).padStart(4, "0")}>`).join("\n")}
endbfchar
endcmap CMapName currentdict /CMap defineresource pop end end`;
    const pdf = buildPdf([
      { dict: "<< /Type /Catalog /Pages 2 0 R >>" },
      { dict: "<< /Type /Pages /Kids [3 0 R] /Count 1 >>" },
      { dict: "<< /Type /Page /Parent 2 0 R /Resources << /Font << /C0 5 0 R >> >> /Contents 4 0 R >>" },
      { dict: "<< >>", stream: `BT /C0 9 Tf 1 0 0 1 50 700 Tm ${tj} ET` },
      { dict: "<< /Type /Font /Subtype /Type0 /BaseFont /ABCDEF+Sans /ToUnicode 6 0 R >>" },
      { dict: "<< >>", stream: cmap },
    ]);
    const read = await pdfText(pdf);
    expect(read.text).toContain(text);
    expect(parseNotice(read.text).rrspLimit).toBe(24450);
  });

  it("keeps a label and its right-aligned amount on one line when each is its own text block", () => {
    const src = [
      "BT 1 0 0 1 50 748 Tm /F1 10 Tf 12 TL (Refund :) Tj T* ET",
      "BT 1 0 0 1 492 748 Tm /F1 10 Tf 12 TL (1 234,56 $) Tj T* ET",
      "BT 1 0 0 1 50 732 Tm /F1 10 Tf 12 TL (Plafond de d\\351duction au titre des REER pour 2026) Tj T* ET",
      "BT 1 0 0 1 492 732 Tm /F1 10 Tf 12 TL (24 450,00 $) Tj T* ET",
    ].join("\n");
    const text = contentText(src, new Map());
    expect(text).toBe("Refund : 1 234,56 $\nPlafond de d\u00e9duction au titre des REER pour 2026 24 450,00 $");
    expect(parseNotice(text)).toMatchObject({ result: "refund", resultAmount: 1234.56, rrspLimit: 24450 });
  });

  it("decodes ASCII85 streams", () => {
    expect(ascii85("<~6<#'^+>=ol+>Fur0H`;23$;1;+=L-!Ap&!%+?Cqo<,*OT.Nh/Z~>")).toBe("BT 1 0 0 1 50 748 Tm (Refund :) Tj T* ET");
  });

  it("reads a ToUnicode bfrange", () => {
    const m = parseCMap("1 begincodespacerange <00> <FF> endcodespacerange 1 beginbfrange <41> <43> <0061> endbfrange");
    expect(m.bytes).toBe(1);
    expect([m.map.get(0x41), m.map.get(0x43)]).toEqual(["a", "c"]);
  });

  it("says when a file isn't a PDF or is encrypted", async () => {
    expect((await pdfText(new TextEncoder().encode("hello"))).readable).toBe(false);
    const enc = await pdfText(new TextEncoder().encode("%PDF-1.7\ntrailer << /Encrypt 9 0 R >>"));
    expect(enc).toMatchObject({ readable: false, encrypted: true });
  });
});

describe("notice reader limits", () => {
  it("refuses a stream that inflates past the cap (a zip bomb) and still reads a normal one", async () => {
    const { inflate, MAX_INFLATED_BYTES } = await import("@/lib/notice/pdf");
    const deflate = async (bytes: Uint8Array) =>
      new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
    const small = new TextEncoder().encode("RRSP deduction limit for 2027 12,345");
    expect(new TextDecoder().decode((await inflate(await deflate(small)))!)).toBe("RRSP deduction limit for 2027 12,345");
    const bomb = await deflate(new Uint8Array(MAX_INFLATED_BYTES + 1024));
    expect(bomb.byteLength).toBeLessThan(100_000);
    expect(await inflate(bomb)).toBeNull();
  });
});
