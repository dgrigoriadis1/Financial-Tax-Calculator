import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  OFFER_UNDATED_FRESH_DAYS,
  activeOffers,
  fromRow,
  offerOpen,
  offersElsewhere,
  offersFor,
  offersOfKind,
  torontoToday,
  type BankOffer,
  type OfferRow,
} from "../lib/accounts/offers";
import { en, fr } from "../lib/i18n/dictionaries";

const offer = (patch: Partial<BankOffer>): BankOffer => ({
  id: "x",
  institution: "tangerine",
  kind: "savings",
  title: "",
  gets: "",
  eligibility: "",
  cap: null,
  capBasis: null,
  lengthDays: null,
  startsOn: null,
  endsOn: null,
  termsUrl: "https://www.tangerine.ca/",
  checkedOn: "2026-12-26",
  ...patch,
});

describe("activeOffers", () => {
  it("keeps an offer through its end date and hides it the day after", () => {
    const o = offer({ endsOn: "2027-01-31" });
    expect(activeOffers([o], "2027-01-31")).toHaveLength(1);
    expect(activeOffers([o], "2027-02-01")).toHaveLength(0);
  });

  it("hides an offer whose start date is still ahead", () => {
    const o = offer({ startsOn: "2027-01-05", endsOn: "2027-03-31" });
    expect(activeOffers([o], "2027-01-04")).toHaveLength(0);
    expect(activeOffers([o], "2027-01-05")).toHaveLength(1);
  });

  it("shows an offer with no end date while it was read in the last 40 days, then hides it until it is read again", () => {
    const o = offer({ startsOn: "2026-09-29", endsOn: null, checkedOn: "2026-12-26" });
    expect(activeOffers([o], "2026-12-26")).toHaveLength(1);
    expect(OFFER_UNDATED_FRESH_DAYS).toBe(40);
    expect(activeOffers([o], "2027-02-04")).toHaveLength(1); // 40 days after the read
    expect(activeOffers([o], "2027-02-05")).toHaveLength(0);
  });

  it("orders by Anna's bank order, then soonest end first, and refuses a bad date", () => {
    const list = [
      offer({ id: "t-late", endsOn: "2027-03-31" }),
      offer({ id: "ws", institution: "wealthsimple", endsOn: null }),
      offer({ id: "t-soon", endsOn: "2027-01-31" }),
      offer({ id: "cibc", institution: "cibc", endsOn: "2027-06-30" }),
    ];
    expect(activeOffers(list, "2026-12-26").map((o) => o.id)).toEqual(["cibc", "t-soon", "t-late", "ws"]);
    expect(offerOpen(list[0], "not a date")).toBe(false);
  });

  it("splits offers by bank held and by kind", () => {
    const list = [offer({ id: "a" }), offer({ id: "b", institution: "simplii", kind: "chequing" }), offer({ id: "c", institution: "wealthsimple", kind: "card" })];
    expect(offersFor(list, "tangerine").map((o) => o.id)).toEqual(["a"]);
    expect(offersElsewhere(list, ["tangerine", ""]).map((o) => o.id)).toEqual(["b", "c"]);
    expect(offersOfKind(list, ["savings", "chequing"]).map((o) => o.id)).toEqual(["a", "b"]);
  });

  it("reads today's date in Toronto, not UTC", () => {
    // 03:00 UTC on Jan 1 is still Dec 31 in Toronto.
    expect(torontoToday(new Date("2027-01-01T03:00:00Z"))).toBe("2026-12-31");
  });
});

describe("fromRow", () => {
  const row: OfferRow = {
    id: "simplii-chequing-350",
    institution: "simplii",
    kind: "chequing",
    title_en: "Title",
    title_fr: "Titre",
    gets_en: "Gets",
    gets_fr: "Obtient",
    eligibility_en: "Who",
    eligibility_fr: "Qui",
    cap: "350.00",
    cap_basis: "bonus",
    length_days: 150,
    starts_on: null,
    ends_on: "2027-01-31",
    terms_url: "https://www.simplii.com/en/bank-accounts/no-fee-chequing.html",
    checked_on: "2026-12-26",
  };

  it("reads the row in the page's language, with the cap as a number", () => {
    expect(fromRow(row, "fr")).toMatchObject({ title: "Titre", gets: "Obtient", eligibility: "Qui", cap: 350, capBasis: "bonus", endsOn: "2027-01-31" });
  });

  it("drops a row with an unknown institution, kind or a non-https terms link", () => {
    expect(fromRow({ ...row, institution: "mystery-bank" }, "en")).toBeNull();
    expect(fromRow({ ...row, kind: "lottery" }, "en")).toBeNull();
    expect(fromRow({ ...row, terms_url: "http://example.com" }, "en")).toBeNull();
  });
});

describe("first offer data load (supabase/data/2026-12-26-bank-offers.sql)", () => {
  const sql = readFileSync(new URL("../../supabase/data/2026-12-26-bank-offers.sql", import.meta.url), "utf8");
  const body = sql.slice(sql.indexOf("insert into public.bank_offers"));

  it("links every offer to the institution's own site and dates the read", () => {
    const urls = [...body.matchAll(/'(https:\/\/[^']+)'/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThanOrEqual(4);
    for (const u of urls) expect(u).toMatch(/^https:\/\/(help\.wealthsimple\.com|www\.tangerine\.ca|www\.simplii\.com)\//);
    expect([...body.matchAll(/'(\d{4}-\d{2}-\d{2})'\)/g)].map((m) => m[1]).every((d) => d === "2026-12-26")).toBe(true);
  });

  it("never pushes the offer: no 'you should', 'apply for' or 'sign up for'", () => {
    expect(body).not.toMatch(/you should|apply for|sign up for|vous devriez|inscrivez-vous/i);
  });
});

describe("offer copy", () => {
  it("states facts in both languages, with the same placeholders", () => {
    expect(en.worth.offers.ends).toContain("{date}");
    expect(fr.worth.offers.ends).toContain("{date}");
    for (const k of ["purchases", "deposits", "bonus"] as const) {
      expect(en.worth.offers.cap[k]).toContain("{amount}");
      expect(fr.worth.offers.cap[k]).toContain("{amount}");
    }
    const all = [...Object.values(en.worth.offers), ...Object.values(fr.worth.offers)].flatMap((v) => (typeof v === "string" ? [v] : Object.values(v)));
    for (const s of all) expect(s).not.toMatch(/you should|we recommend|apply for|vous devriez|nous recommandons/i);
  });
});
