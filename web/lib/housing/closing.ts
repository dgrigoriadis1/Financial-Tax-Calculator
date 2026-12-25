/**
 * Closing costs and buyer credits for Try a new place (idea 52, Dimitri, Dec 23, 2026: "Add it").
 * The tax on buying a home (Québec's "welcome tax", Ontario's land transfer tax, B.C.'s property
 * transfer tax) worked out from each government's own brackets, the first-time buyer relief each
 * offers, and the tax credits a first home brings back. Every figure is from the official page
 * named beside it, read Dec 23, 2026. Pure functions, no React.
 */
import { FEDERAL_BY_YEAR } from "../tax/years";
import type { ProvinceCode } from "../tax/provinces";
import { premiumTax } from "./mortgage";

export const CLOSING_CHECKED_ON = "2026-12-23";
/** The tax year whose federal lowest rate turns the home buyers' amount into dollars: a purchase from January 2027. */
export const CLOSING_TAX_YEAR = 2027 as const;

export const CLOSING_SOURCES = {
  montreal: "https://montreal.ca/en/articles/how-property-transfer-duties-are-calculated-9279",
  quebec: "https://www.quebec.ca/gouvernement/gestion-municipale/finances-fiscalite-municipales/fiscalite/droits-mutations-immobilieres",
  ontario: "https://www.ontario.ca/document/land-transfer-tax/calculating-land-transfer-tax",
  ontarioRefund: "https://www.ontario.ca/document/land-transfer-tax/land-transfer-tax-refunds-first-time-homebuyers",
  toronto: "https://www.toronto.ca/services-payments/property-taxes-utilities/municipal-land-transfer-tax-mltt/",
  bc: "https://www2.gov.bc.ca/gov/content/taxes/property-taxes/property-transfer-tax",
  manitoba: "https://www.gov.mb.ca/finance/other/landtransfertax.html",
  newBrunswick: "https://laws.gnb.ca/en/document/cs/R-2.1",
  halifax: "https://www.halifax.ca/home-property/property-taxes/taxes-halifax",
  alberta: "https://www.alberta.ca/system/files/sartr-land-titles-and-surveys-common-documents-fee-schedule.pdf",
  saskatchewan: "https://www.saskregistries.ca/hubfs/Fees/Documents/Land-Title-Fees-Table-05-2024.pdf",
  newfoundland: "https://www.gov.nl.ca/gs/files/forms-files-fees-deed.pdf",
  bcFirstTime: "https://www2.gov.bc.ca/gov/content/taxes/property-taxes/property-transfer-tax/exemptions/first-time-home-buyers/current-amount",
  federalCredit: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31270-home-buyers-amount.html",
  quebecCredit: "https://www.revenuquebec.ca/en/citizens/tax-credits/home-buyers-tax-credit/",
  quebecAccess: "https://www.revenuquebec.ca/en/citizens/tax-credits/tax-credit-for-access-to-homeownership/",
} as const;

/** [up to this amount, rate] in order; the last band has no top. */
type Bands = ReadonlyArray<readonly [number, number]>;

/** Montréal from January 1, 2027 (montreal.ca, updated Nov 24, 2026): its $700,000 example comes to $9,303.50. */
export const MONTREAL_2027: Bands = [
  [64_400, 0.005],
  [322_600, 0.01],
  [552_300, 0.015],
  [1_104_700, 0.02],
  [2_136_500, 0.025],
  [3_113_000, 0.035],
  [Infinity, 0.04],
];
/** Québec's base brackets for 2027 (quebec.ca, Act respecting duties on transfers of immovables, s. 2): its $350,000 example comes to $3,315. */
export const QUEBEC_2027: Bands = [
  [64_400, 0.005],
  [322_600, 0.01],
  [Infinity, 0.015],
];
/** Ontario since January 1, 2017 (ontario.ca): $400,000 comes to $4,475. The 2.5% band is for land with one or two single-family homes. */
export const ONTARIO: Bands = [
  [55_000, 0.005],
  [250_000, 0.01],
  [400_000, 0.015],
  [2_000_000, 0.02],
  [Infinity, 0.025],
];
/** Toronto's own land transfer tax for a home with one or two single-family residences (toronto.ca, modified Dec 22, 2026), on top of Ontario's. */
export const TORONTO_MLTT: Bands = [
  [55_000, 0.005],
  [250_000, 0.01],
  [400_000, 0.015],
  [2_000_000, 0.02],
  [3_000_000, 0.025],
  [4_000_000, 0.044],
  [5_000_000, 0.0545],
  [10_000_000, 0.065],
  [20_000_000, 0.0755],
  [Infinity, 0.086],
];
/** Toronto's first-time home buyer rebate: up to $4,475. */
export const TORONTO_REBATE_MAX = 4_475;
/** B.C. (gov.bc.ca, updated Dec 3, 2025): 1%, 2% and 3%, plus a further 2% on residential value over $3,000,000. */
export const BC: Bands = [
  [200_000, 0.01],
  [2_000_000, 0.02],
  [Infinity, 0.03],
];
const BC_FURTHER = { over: 3_000_000, rate: 0.02 } as const;

/** Manitoba (gov.mb.ca, land transfer tax): nothing on the first $30,000, then 0.5%, 1%, 1.5% and 2% over $200,000. */
export const MANITOBA: Bands = [
  [30_000, 0],
  [90_000, 0.005],
  [150_000, 0.01],
  [200_000, 0.015],
  [Infinity, 0.02],
];
/** New Brunswick (Real Property Transfer Tax Act, s. 2(1.03), consolidated to Jan 1, 2024): 1% of the greater of price and assessed value. */
export const NEW_BRUNSWICK_RATE = 0.01;
/**
 * Halifax Regional Municipality (halifax.ca): deed transfer tax of 1.5% of the purchase price. Confirmed on
 * Service Nova Scotia's list of municipal rates (July 2026, read Dec 25, 2026), where other towns charge 1% to 1.5%.
 * Halifax is the only Nova Scotia city in Anna's city list, so the others aren't needed yet.
 */
export const HALIFAX_RATE = 0.015;

/** Alberta has no transfer tax; Land Titles charges $50 plus $5 for each $5,000 or part of it, on the land's value for the transfer and on the principal for the mortgage (alberta.ca fee schedule, same from Jan 1, 2027; Land Titles Act: "or portion thereof"). */
export const ALBERTA_TITLE_FEE = { base: 50, per: 5, step: 5_000 } as const;
export function albertaTitleFee(amount: number): number {
  if (amount <= 0) return 0;
  const f = ALBERTA_TITLE_FEE;
  return f.base + f.per * Math.ceil(amount / f.step);
}

/** Saskatchewan has no transfer tax; ISC charges 0.4% of the title's value to transfer it (free to $500, $25 to $6,300). */
export const SASK_TRANSFER = { freeTo: 500, flatTo: 6_300, flat: 25, rate: 0.004 } as const;
/** ISC's mortgage registration fee by the mortgage's amount, for the first four titles: [up to, fee]. */
export const SASK_MORTGAGE: ReadonlyArray<readonly [number, number]> = [
  [249_999.99, 180],
  [500_000, 250],
  [750_000, 500],
  [1_000_000, 750],
  [Infinity, 1_000],
];
export function saskTransferFee(value: number): number {
  const f = SASK_TRANSFER;
  if (value <= f.freeTo) return 0;
  if (value <= f.flatTo) return f.flat;
  return cents(value * f.rate);
}
export function saskMortgageFee(amount: number): number {
  if (amount <= 0) return 0;
  return SASK_MORTGAGE.find(([top]) => amount <= top)![1];
}

/**
 * Newfoundland and Labrador has no transfer tax; the Registry of Deeds charges $100 on the
 * first $500 of the property's value (the deed) or the amount secured (the mortgage), plus
 * 40 cents for each further $100 or part of it. A mortgage's fee is at most $5,000
 * (Schedule of Fees, Registry of Deeds, dated May 1, 2007, read Dec 24, 2026).
 */
export const NL_DEEDS_FEE = { base: 100, baseTo: 500, per: 0.4, step: 100, mortgageMax: 5_000 } as const;
export function nlDeedFee(amount: number): number {
  if (amount <= 0) return 0;
  const f = NL_DEEDS_FEE;
  if (amount <= f.baseTo) return f.base;
  return cents(f.base + f.per * Math.ceil((amount - f.baseTo) / f.step));
}
export function nlMortgageFee(amount: number): number {
  return Math.min(nlDeedFee(amount), NL_DEEDS_FEE.mortgageMax);
}

/** Ontario's first-time buyer refund: at most $4,000 (no tax on the first $368,000). */
export const ONTARIO_REFUND_MAX = 4_000;
/** B.C.'s first-time buyers' exemption from April 1, 2024: all of it to $500,000, $8,000 to $835,000, then less until $860,000. */
export const BC_FIRST_TIME = { full: 500_000, flat: 8_000, flatTo: 835_000, endsAt: 860_000 } as const;
/** CRA line 31270: up to $10,000, a non-refundable credit at the lowest federal rate. */
export const FEDERAL_HOME_BUYERS_AMOUNT = 10_000;
/** Revenu Québec's home buyers' tax credit: at most $1,400. */
export const QUEBEC_HOME_BUYERS_CREDIT = 1_400;
/** Revenu Québec's tax credit for access to homeownership: "can reach $5,875"; its own rules decide who gets it. */
export const QUEBEC_ACCESS_MAX = 5_875;

const cents = (n: number) => Math.round(n * 100) / 100;

/** Tax on an amount by bands. */
export function byBands(amount: number, bands: Bands): number {
  let total = 0;
  let floor = 0;
  for (const [top, rate] of bands) {
    if (amount <= floor) break;
    total += (Math.min(amount, top) - floor) * rate;
    floor = top;
  }
  return cents(total);
}

export type TransferRegion = "montreal" | "quebec" | "ontario" | "toronto" | "bc" | "manitoba" | "newBrunswick" | "halifax" | "alberta" | "saskatchewan" | "newfoundland";

export interface ClosingCosts {
  /** Which rules apply; null when Anna doesn't have them yet for this province. */
  region: TransferRegion | null;
  /** The tax on buying, before any first-time relief; null when not known. */
  transferTax: number | null;
  /** Toronto's own land transfer tax, on top of Ontario's (0 elsewhere). */
  cityTax: number;
  /** Toronto's first-time rebate on its own tax (0 elsewhere or when not first-time). */
  cityRelief: number;
  /** What a first-time buyer gets off the provincial tax (0 when not first-time or none applies). */
  firstTimeRelief: number;
  /** The tax left to pay at closing, the city's included. */
  transferDue: number | null;
  /** Sales tax on the mortgage insurance premium, due at closing (0 where none applies or no insurance). */
  premiumTax: number;
  /** Down payment, the tax left, the sales tax on the insurance and any quotes typed: the cash the buyer brings so far. */
  cashAtClosing: number;
  /** Federal home buyers' amount in dollars back (first-time buyers). */
  federalCredit: number;
  /** Québec's home buyers' tax credit (first-time buyers in Québec). */
  quebecCredit: number;
}

export function regionFor(province: ProvinceCode, cityId: string): TransferRegion | null {
  if (province === "QC") return cityId === "montreal" ? "montreal" : "quebec";
  if (province === "ON") return cityId === "toronto" ? "toronto" : "ontario";
  if (province === "BC") return "bc";
  if (province === "MB") return "manitoba";
  if (province === "NB") return "newBrunswick";
  if (province === "NS" && cityId === "halifax") return "halifax";
  if (province === "AB") return "alberta";
  if (province === "SK") return "saskatchewan";
  if (province === "NL") return "newfoundland";
  return null;
}

function transferFor(region: TransferRegion, price: number): number {
  switch (region) {
    case "montreal":
      return byBands(price, MONTREAL_2027);
    case "quebec":
      return byBands(price, QUEBEC_2027);
    case "ontario":
    case "toronto":
      return byBands(price, ONTARIO);
    case "bc":
      return cents(byBands(price, BC) + Math.max(0, price - BC_FURTHER.over) * BC_FURTHER.rate);
    case "manitoba":
      return byBands(price, MANITOBA);
    case "newBrunswick":
      return Math.round(price * NEW_BRUNSWICK_RATE);
    case "halifax":
      return cents(price * HALIFAX_RATE);
    case "alberta":
      return albertaTitleFee(price);
    case "saskatchewan":
      return saskTransferFee(price);
    case "newfoundland":
      return nlDeedFee(price);
  }
}

/** Only Ontario (and Toronto on top) and B.C. take less tax from a first-time buyer here. */
export function hasFirstTimeRelief(region: TransferRegion | null): boolean {
  return region === "ontario" || region === "toronto" || region === "bc";
}

function reliefFor(region: TransferRegion, price: number, tax: number): number {
  if (region === "ontario" || region === "toronto") return Math.min(tax, ONTARIO_REFUND_MAX);
  if (region === "bc") {
    const f = BC_FIRST_TIME;
    if (price <= f.full) return tax;
    if (price <= f.flatTo) return Math.min(tax, f.flat);
    if (price < f.endsAt) return Math.min(tax, cents((f.flat * (f.endsAt - price)) / (f.endsAt - f.flatTo)));
    return 0;
  }
  return 0;
}

/** Closing costs for a price in a province and city; the tax base is the price (Québec uses the higher of price and assessed value). */
export function closingCosts({ price, down, province, cityId, firstTime, quotes = 0, premium = 0 }: { price: number; down: number; province: ProvinceCode; cityId: string; firstTime: boolean; quotes?: number; premium?: number }): ClosingCosts {
  const region = regionFor(province, cityId);
  const loan = Math.max(0, price - down) + Math.max(0, premium);
  const mortgageFee = price <= 0 ? 0 : region === "alberta" ? albertaTitleFee(loan) : region === "saskatchewan" ? saskMortgageFee(loan) : region === "newfoundland" ? nlMortgageFee(loan) : 0;
  const transferTax = region && price > 0 ? transferFor(region, price) + mortgageFee : region ? 0 : null;
  const firstTimeRelief = firstTime && region && transferTax ? reliefFor(region, price, transferTax) : 0;
  const cityTax = region === "toronto" && price > 0 ? byBands(price, TORONTO_MLTT) : 0;
  const cityRelief = firstTime ? Math.min(cityTax, TORONTO_REBATE_MAX) : 0;
  const transferDue = transferTax === null ? null : cents(transferTax - firstTimeRelief + cityTax - cityRelief);
  const federalCredit = firstTime ? cents(FEDERAL_HOME_BUYERS_AMOUNT * FEDERAL_BY_YEAR[CLOSING_TAX_YEAR].lowestRate) : 0;
  const quebecCredit = firstTime && province === "QC" ? QUEBEC_HOME_BUYERS_CREDIT : 0;
  const insuranceTax = premiumTax(Math.max(0, premium), province);
  return { region, transferTax, cityTax, cityRelief, firstTimeRelief, transferDue, premiumTax: insuranceTax, cashAtClosing: cents(down + (transferDue ?? 0) + insuranceTax + Math.max(0, quotes)), federalCredit, quebecCredit };
}
