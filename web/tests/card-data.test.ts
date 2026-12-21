import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SPEND_CATEGORIES } from "../lib/cards/engine";

/**
 * Checks the reviewed card data loads in supabase/data/ before they run:
 * every card carries its official source and the date it was read, earn
 * rates use only Anna's categories, and every card added has a base rate and
 * a logged change. The SQL is parsed, not run.
 */

const dataDir = new URL("../../supabase/data/", import.meta.url);
const files = readdirSync(dataDir).filter((f) => f.endsWith(".sql"));
const read = (f: string) => readFileSync(new URL(f, dataDir), "utf8");

type Value = string | number | boolean | null | string[];
type Row = Record<string, Value>;

/** Splits "a, 'b, c', array['x','y'], null" into values, honouring quotes and brackets. */
function parseTuple(src: string): Value[] {
  const out: Value[] = [];
  let i = 0;
  const skip = () => {
    while (i < src.length && /\s/.test(src[i])) i++;
  };
  const str = () => {
    let s = "";
    i++; // opening quote
    while (i < src.length) {
      if (src[i] === "'" && src[i + 1] === "'") {
        s += "'";
        i += 2;
      } else if (src[i] === "'") {
        i++;
        break;
      } else s += src[i++];
    }
    return s;
  };
  while (i < src.length) {
    skip();
    if (src[i] === "'") out.push(str());
    else if (src.startsWith("array[", i)) {
      i += 6;
      const items: string[] = [];
      while (src[i] !== "]") {
        skip();
        if (src[i] === "'") items.push(str());
        else i++;
      }
      i++;
      out.push(items);
    } else {
      const m = /^[^,]+/.exec(src.slice(i));
      const raw = (m ? m[0] : "").trim();
      i += m ? m[0].length : 0;
      out.push(raw === "null" ? null : raw === "true" ? true : raw === "false" ? false : Number(raw));
    }
    skip();
    if (src[i] === ",") i++;
  }
  return out;
}

/** Top-level "( ... )" groups of a VALUES list, read character by character (quotes with '' escapes kept whole). */
function tuplesOf(src: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = -1;
  let inQuote = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuote) {
      if (ch === "'") {
        if (src[i + 1] === "'") i++;
        else inQuote = false;
      }
      continue;
    }
    if (ch === "'") inQuote = true;
    else if (ch === "(") {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === ")") {
      depth--;
      if (depth === 0 && start >= 0) {
        out.push(src.slice(start, i + 1));
        start = -1;
      }
    }
  }
  return out;
}

/** Rows of every "insert into public.<table> (cols) values (...), (...);" in the SQL. */
function rowsOf(sql: string, table: string): Row[] {
  const rows: Row[] = [];
  const body = sql
    .split("\n")
    .filter((l) => !l.trim().startsWith("--"))
    .join("\n");
  const re = new RegExp(`insert into public\\.${table} \\(([^)]*)\\) values\\s*([\\s\\S]*?);\\s*(?:\\n|$)`, "g");
  for (const m of body.matchAll(re)) {
    const cols = m[1].split(",").map((c) => c.trim());
    // Each tuple starts on its own line with " (" and ends with ")" or "),".
    const tuples = tuplesOf(m[2]);
    for (const t of tuples) {
      const vals = parseTuple(t.slice(1, -1));
      rows.push(Object.fromEntries(cols.map((c, k) => [c, vals[k] ?? null])));
    }
  }
  return rows;
}

const categories = new Set<string>(SPEND_CATEGORIES);

describe("card data loads", () => {
  it("finds the data files", () => {
    expect(files.length).toBeGreaterThan(5);
  });

  for (const file of files) {
    const sql = read(file);

    it(`${file}: every card names its official source and the date it was read`, () => {
      for (const card of rowsOf(sql, "cards")) {
        expect(String(card.source_url), String(card.id)).toMatch(/^https:\/\//);
        expect(String(card.checked_on), String(card.id)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(String(card.id)).toMatch(/^[a-z0-9-]{2,60}$/);
      }
    });

    it(`${file}: earn rates and caps use only Anna's spending categories`, () => {
      for (const r of rowsOf(sql, "card_earn_rates")) {
        expect(categories.has(String(r.category)), `${r.card_id} ${r.category}`).toBe(true);
        expect(Number(r.rate)).toBeGreaterThanOrEqual(0);
      }
      for (const g of rowsOf(sql, "card_cap_groups")) {
        for (const c of g.categories as string[]) expect(categories.has(c), `${g.card_id} ${c}`).toBe(true);
        expect(Number(g.annual_cap)).toBeGreaterThan(0);
      }
    });
  }

  describe("Dec 21, 2026 batch", () => {
    const sql = read("2026-12-21-more-cards.sql");
    const cards = rowsOf(sql, "cards");
    const ids = cards.map((c) => String(c.id));
    const rates = rowsOf(sql, "card_earn_rates");
    const changes = rowsOf(sql, "card_data_changes");

    it("adds ten cards, none from American Express", () => {
      expect(cards).toHaveLength(10);
      expect(new Set(ids).size).toBe(10);
      for (const c of cards) expect(String(c.issuer)).not.toMatch(/american express|amex/i);
    });

    it("gives every card a base rate and a logged change at its own source", () => {
      for (const c of cards) {
        expect(rates.some((r) => r.card_id === c.id && r.category === "other"), String(c.id)).toBe(true);
        const change = changes.find((x) => x.card_id === c.id);
        expect(change?.field, String(c.id)).toBe("card added");
        expect(change?.source_url).toBe(c.source_url);
        expect(c.checked_on).toBe("2026-12-21");
      }
    });

    it("keeps the figures read on the issuers' pages", () => {
      const byId = Object.fromEntries(cards.map((c) => [String(c.id), c]));
      const rate = (id: string, cat: string) => rates.find((r) => r.card_id === id && r.category === cat);
      expect(byId["bmo-cashback-we"].annual_fee).toBe(139);
      expect(rate("bmo-cashback-we", "grocery")).toMatchObject({ rate: 5, monthly_cap: 500 });
      expect(byId["cibc-aeroplan-vi"]).toMatchObject({ annual_fee: 139, welcome_points: 25000, welcome_min_spend: 6000 });
      expect(rate("cibc-dividend-visa", "grocery")?.rate).toBe(2);
      expect(rate("td-cash-back-visa", "other")?.rate).toBe(0.5);
      expect(byId["scotia-momentum-no-fee"]).toMatchObject({ welcome_cashback: 80, welcome_ends_on: "2027-04-30" });
      expect(byId["rbc-ion-visa"]).toMatchObject({ welcome_points: 7000, welcome_ends_on: "2027-01-12" });
    });
  });
});
