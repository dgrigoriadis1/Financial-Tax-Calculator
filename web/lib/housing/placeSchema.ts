/**
 * What the person tries on Try a new place (idea 50), kept in the one profile as field `newPlace`.
 * Only the stored shape and its reading live here, so the profile schema can load it without the
 * budget engine (lib/housing/newPlace.ts has the rest).
 */
import { z } from "zod";
import { cleanText } from "../security/text";
import { findCity, RENT_SIZES, type RentSize } from "./rents";

export const PLACE_MODES = ["rent", "buy"] as const;
export type PlaceMode = (typeof PLACE_MODES)[number];

export interface NewPlace {
  mode: PlaceMode;
  /** A city id from lib/housing/rents.ts; "" starts from the province's biggest city. */
  city: string;
  /** A zone name in that city; "" for the city as a whole. */
  zone: string;
  size: RentSize;
  /** Rent the person typed for a place they saw; 0 uses the average. */
  rent: number;
  price: number;
  down: number;
  /** Yearly rate in percent; 0 starts from the posted 5-year rate. */
  rate: number;
  years: number;
  /** The regular cost in the budget that's the person's housing now ("" when none). */
  nowBill: string;
  /** Buying: condo or strata fees a month, as the listing gives them (0 when none). */
  condoFees: number;
  /** Buying: property tax a year, from the listing or the city's tax bill (0 when not known). */
  propertyTax: number;
  /** Buying: the person says it's their first home, for first-time buyer relief and credits. */
  firstTime: boolean;
  /** Buying: the notary's or lawyer's quote, and the inspection's, as the person gets them (0 until then). */
  legalFee: number;
  inspection: number;
  /** Home or tenant insurance a month as the person typed it; null starts from the Canadian average (lib/housing/insurance.ts). */
  insurance: number | null;
}

/** The design's sample place to start from: $450,000 with 10% down over 25 years. */
export const EMPTY_NEW_PLACE: NewPlace = { mode: "rent", city: "", zone: "", size: "b1", rent: 0, price: 450_000, down: 45_000, rate: 0, years: 25, nowBill: "", condoFees: 0, propertyTax: 0, firstTime: false, legalFee: 0, inspection: 0, insurance: null };

const MAX_PRICE = 20_000_000;
const money = (max: number, fallback: number) =>
  z.unknown().transform((raw) => {
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n * 100) / 100, max) : fallback;
  });

const schema = z.object({
  mode: z.enum(PLACE_MODES).catch(EMPTY_NEW_PLACE.mode),
  city: z.unknown().transform((s) => (typeof s === "string" && findCity(s) ? s : "")),
  zone: z.unknown().transform((s) => cleanText(s, 80)),
  size: z.enum(RENT_SIZES).catch(EMPTY_NEW_PLACE.size),
  rent: money(100_000, 0),
  price: money(MAX_PRICE, EMPTY_NEW_PLACE.price),
  down: money(MAX_PRICE, EMPTY_NEW_PLACE.down),
  rate: z.unknown().transform((raw) => {
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.min(Math.round(n * 100) / 100, 25) : 0;
  }),
  years: z.unknown().transform((raw) => {
    const n = Math.round(Number(raw));
    return Number.isFinite(n) && n >= 5 && n <= 30 ? n : EMPTY_NEW_PLACE.years;
  }),
  nowBill: z.unknown().transform((s) => (typeof s === "string" && /^[a-z0-9]{0,16}$/.test(s) ? s : "")),
  condoFees: money(100_000, 0),
  propertyTax: money(1_000_000, 0),
  firstTime: z.boolean().catch(false),
  legalFee: money(100_000, 0),
  inspection: money(100_000, 0),
  insurance: z.unknown().transform((raw) => {
    if (raw === null || raw === undefined || raw === "") return null;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n * 100) / 100, 100_000) : null;
  }),
});

/** Reads what's stored, field by field; anything missing or broken takes the default. */
export function parseNewPlace(raw: unknown): NewPlace {
  if (raw === null || typeof raw !== "object") return { ...EMPTY_NEW_PLACE };
  const r = schema.safeParse({ ...EMPTY_NEW_PLACE, ...(raw as object) });
  return r.success ? r.data : { ...EMPTY_NEW_PLACE };
}

export const hasNewPlace = (p: NewPlace): boolean => JSON.stringify(p) !== JSON.stringify(EMPTY_NEW_PLACE);
