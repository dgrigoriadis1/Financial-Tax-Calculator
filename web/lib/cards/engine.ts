/**
 * Credit card optimizer engine: pure functions, no React, no network.
 *
 * Ported from the original credit-cards.html logic (Feb 2026), with fixes:
 * - a welcome bonus only counts if your spending reaches its minimum in time;
 * - monthly earn caps are respected;
 * - every card carries its official source link and the date it was checked.
 *
 * Card data itself lives in Supabase (tables cards, card_earn_rates,
 * card_perks, reward_programs), kept current by the data steward role from
 * issuers' official pages only. Not financial advice.
 */

export const SPEND_CATEGORIES = [
  "grocery",
  "dining",
  "gas",
  "transit",
  "pharmacy",
  "streaming",
  "online",
  "utilities",
  "flights",
  "hotels",
  "foreign",
  "entertainment",
  "other",
] as const;
export type SpendCategory = (typeof SPEND_CATEGORIES)[number];
export type MonthlySpend = Partial<Record<SpendCategory, number>>;

export type PerkCondition = "always" | "travel" | "flights" | "hotels" | "dining" | "entertainment";
export type TravelHabit = "no" | "sometimes" | "often";

export interface EarnRate {
  /** Points per dollar for a points card, or percent back for a cash back card. */
  rate: number;
  /** Most monthly spending in this category that earns this rate; the rest earns the card's base ("other") rate. */
  monthlyCap?: number | null;
}

export interface Perk {
  label: string;
  /** Anna's estimate of the yearly value to someone who uses it, in dollars. */
  estValue: number;
  condition: PerkCondition;
}

export interface Card {
  id: string;
  issuer: string;
  name: string;
  kind: "points" | "cashback";
  annualFee: number;
  /** Minimum personal income to apply, if the issuer sets one. */
  incomePersonal?: number | null;
  /** Foreign transaction fee in percent; 0 when there is none. */
  fxFeePct: number;
  /** Cents per point for the card's program (points cards only). */
  centsPerPoint?: number | null;
  /**
   * Higher value for travel programs when points go to flights (Dimitri,
   * Dec 18, 2026: 1 to 1.5 cents). Null for fixed-value programs.
   */
  centsPerPointHigh?: number | null;
  earn: Partial<Record<SpendCategory, EarnRate>>;
  welcomePoints?: number | null;
  welcomeCashback?: number | null;
  welcomeMinSpend?: number | null;
  welcomeMonths?: number | null;
  /** A new annual fee the issuer has announced and its start day, while that day is still ahead. */
  nextFee?: { amount: number; from: string } | null;
  /** True when the issuer rebates the annual fee for the first year (as a current offer). */
  firstYearFeeWaived?: boolean | null;
  perks: Perk[];
  /** Cards where you pick your own bonus categories (e.g. "2% in 3 categories you choose"). */
  chosenCategories?: { count: number; rate: number; eligible: SpendCategory[] } | null;
  /**
   * Yearly spending limits shared by several bonus categories (e.g. "4% on the
   * first $20,000 a year at grocery stores and gas stations combined"). Above
   * the limit those purchases earn the base ("other") rate. Applied in order,
   * narrowest first; when a limit is hit, every category in it is cut back in
   * proportion to its spending.
   */
  capGroups?: { categories: SpendCategory[]; annualCap: number }[] | null;
  sourceUrl: string;
  checkedOn: string;
  /** Not checked for more than 60 days: shown with a note, never the money check's best card. */
  stale?: boolean;
}

export interface CategoryEarn {
  category: SpendCategory;
  monthly: number;
  annualValue: number;
  annualPoints: number;
}

export interface CardValue {
  earn: number;
  fxCost: number;
  perkValue: number;
  relevantPerks: number;
  fee: number;
  annualPoints: number;
  welcomeValue: number;
  welcomeReachable: boolean;
  /** The first-year fee rebate, if the issuer offers one; counted in the first year only. */
  feeRebate: number;
  netAnnual: number;
  firstYear: number;
  categories: CategoryEarn[];
}

const nonNeg = (n: number | undefined | null) => (typeof n === "number" && Number.isFinite(n) && n > 0 ? n : 0);

/** How relevant a perk is to someone with this spending: 1 full value, 0.5 maybe, 0 not at all. */
export function perkWeight(condition: PerkCondition, spend: MonthlySpend, travel: TravelHabit): number {
  const flights = nonNeg(spend.flights) > 0;
  const hotels = nonNeg(spend.hotels) > 0;
  switch (condition) {
    case "always":
      return 1;
    case "travel":
      return flights || hotels || travel === "often" ? 1 : travel === "sometimes" ? 0.5 : 0;
    case "flights":
      return flights ? 1 : hotels ? 0.5 : 0;
    case "hotels":
      return hotels ? 1 : flights ? 0.5 : 0;
    case "dining":
      return nonNeg(spend.dining) > 0 ? 1 : 0;
    case "entertainment":
      return nonNeg(spend.entertainment) > 0 ? 1 : 0;
  }
}

/** "low" values points at the program's base rate; "high" at its flights value where it has one. */
export type PointValue = "low" | "high";

export function centsFor(card: Card, pointValue: PointValue = "low"): number {
  const high = nonNeg(card.centsPerPointHigh);
  return pointValue === "high" && high > 0 ? high : nonNeg(card.centsPerPoint);
}

function valuePerDollar(card: Card, rate: number, pointValue: PointValue): { value: number; points: number } {
  if (card.kind === "cashback") return { value: rate / 100, points: 0 };
  return { value: (rate * centsFor(card, pointValue)) / 100, points: rate };
}

/** Earn rates with any chosen categories filled in: your highest-spend eligible categories get the bonus rate. */
export function effectiveEarn(card: Card, spend: MonthlySpend): Card["earn"] {
  const earn = { ...card.earn };
  const choice = card.chosenCategories;
  if (choice) {
    const picks = [...choice.eligible]
      .filter((c) => nonNeg(spend[c]) > 0)
      .sort((a, b) => nonNeg(spend[b]) - nonNeg(spend[a]))
      .slice(0, choice.count);
    for (const c of picks) if ((earn[c]?.rate ?? 0) < choice.rate) earn[c] = { rate: choice.rate };
  }
  return earn;
}

export function calcCardValue(
  card: Card,
  spend: MonthlySpend,
  travel: TravelHabit = "sometimes",
  pointValue: PointValue = "low",
): CardValue {
  const rates = effectiveEarn(card, spend);
  const base = rates.other ?? { rate: 0 };
  let earn = 0;
  let annualPoints = 0;
  const categories: CategoryEarn[] = [];

  // Yearly spending that earns each category's own rate, and the rest at the base rate.
  const boosted: Partial<Record<SpendCategory, number>> = {};
  const atBase: Partial<Record<SpendCategory, number>> = {};
  for (const category of SPEND_CATEGORIES) {
    const monthly = nonNeg(spend[category]);
    if (!monthly) continue;
    const r = rates[category] ?? base;
    const capped = r.monthlyCap != null ? Math.min(monthly, r.monthlyCap) : monthly;
    boosted[category] = 12 * capped;
    atBase[category] = 12 * (monthly - capped);
  }
  for (const group of card.capGroups ?? []) {
    const cap = nonNeg(group.annualCap);
    const total = group.categories.reduce((sum, c) => sum + (boosted[c] ?? 0), 0);
    if (total <= cap) continue;
    const keep = total > 0 ? cap / total : 0;
    for (const c of group.categories) {
      const b = boosted[c] ?? 0;
      if (!b) continue;
      boosted[c] = b * keep;
      atBase[c] = (atBase[c] ?? 0) + b * (1 - keep);
    }
  }

  for (const category of SPEND_CATEGORIES) {
    const monthly = nonNeg(spend[category]);
    if (!monthly) continue;
    const r = rates[category] ?? base;
    const main = valuePerDollar(card, r.rate, pointValue);
    const over = valuePerDollar(card, base.rate, pointValue);
    const b = boosted[category] ?? 0;
    const rest = atBase[category] ?? 0;
    const annualValue = b * main.value + rest * over.value;
    const pts = b * main.points + rest * over.points;
    earn += annualValue;
    annualPoints += pts;
    categories.push({ category, monthly, annualValue, annualPoints: pts });
  }

  const fxCost = (12 * nonNeg(spend.foreign) * nonNeg(card.fxFeePct)) / 100;

  let perkValue = 0;
  let relevantPerks = 0;
  for (const p of card.perks) {
    const w = perkWeight(p.condition, spend, travel);
    perkValue += nonNeg(p.estValue) * w;
    if (w === 1) relevantPerks += 1;
  }

  const monthlyTotal = SPEND_CATEGORIES.reduce((s, c) => s + nonNeg(spend[c]), 0);
  const minSpend = nonNeg(card.welcomeMinSpend);
  const months = nonNeg(card.welcomeMonths) || 12;
  const welcomeReachable = monthlyTotal * months >= minSpend;
  const welcomeRaw =
    nonNeg(card.welcomePoints) > 0
      ? (nonNeg(card.welcomePoints) * centsFor(card, pointValue)) / 100
      : nonNeg(card.welcomeCashback);
  const welcomeValue = welcomeReachable ? welcomeRaw : 0;

  const fee = nonNeg(card.annualFee);
  const feeRebate = card.firstYearFeeWaived ? fee : 0;
  const netAnnual = earn - fxCost + perkValue - fee;
  return {
    earn,
    fxCost,
    perkValue,
    relevantPerks,
    fee,
    annualPoints,
    welcomeValue,
    welcomeReachable,
    feeRebate,
    netAnnual,
    firstYear: netAnnual + welcomeValue + feeRebate,
    categories,
  };
}

/** The card that earns the most on one kind of spending. */
export interface CategoryBest {
  category: SpendCategory;
  monthly: number;
  card: Card;
  /** What that card earns on this spending in a year, in dollars (foreign spending net of the card's fee). */
  annualValue: number;
}

/**
 * Best card for each spend (design, Dec 21, 2026: the Cards stack): for every category the person
 * spends in, the card that earns the most on that spending alone, biggest spending first. Fees and
 * perks belong to the whole card, so they're left to the optimizer's ranking; cards not checked for
 * 60 days and cards whose income minimum is above the person's income are left out.
 */
export function bestByCategory(cards: Card[], spend: MonthlySpend, opts: { income?: number; travel?: TravelHabit; pointValue?: PointValue } = {}): CategoryBest[] {
  const income = nonNeg(opts.income);
  const pool = cards.filter((c) => !c.stale && (income === 0 || income >= nonNeg(c.incomePersonal)));
  const values = pool.map((card) => ({ card, cats: calcCardValue(card, spend, opts.travel, opts.pointValue).categories }));
  const out: CategoryBest[] = [];
  for (const category of SPEND_CATEGORIES) {
    const monthly = nonNeg(spend[category]);
    if (!monthly) continue;
    let best: CategoryBest | null = null;
    for (const { card, cats } of values) {
      const c = cats.find((x) => x.category === category);
      if (!c) continue;
      const fx = category === "foreign" ? (12 * monthly * nonNeg(card.fxFeePct)) / 100 : 0;
      const annualValue = c.annualValue - fx;
      if (annualValue > 0 && (!best || annualValue > best.annualValue)) best = { category, monthly, card, annualValue };
    }
    if (best) out.push(best);
  }
  return out.sort((a, b) => b.monthly - a.monthly);
}

export type RankMethod = "net" | "firstYear" | "perks" | "points";

export interface RankedCard {
  card: Card;
  value: CardValue;
  /** False when the card's income requirement is above the income you gave. */
  eligible: boolean;
}

export function rankCards(
  cards: Card[],
  spend: MonthlySpend,
  opts: { method?: RankMethod; income?: number; travel?: TravelHabit; pointValue?: PointValue } = {},
): RankedCard[] {
  const method = opts.method ?? "net";
  const income = nonNeg(opts.income);
  const ranked = cards.map((card) => ({
    card,
    value: calcCardValue(card, spend, opts.travel, opts.pointValue),
    eligible: income === 0 || income >= nonNeg(card.incomePersonal),
  }));
  const key = (r: RankedCard) =>
    method === "firstYear"
      ? r.value.firstYear
      : method === "perks"
        ? r.value.relevantPerks
        : method === "points"
          ? r.value.annualPoints
          : r.value.netAnnual;
  return ranked.sort((a, b) => Number(b.eligible) - Number(a.eligible) || key(b) - key(a));
}

/** Net value per period over 12 or 24 months; the welcome bonus lands in the first period. */
export function projectValue(value: CardValue, months: 12 | 24) {
  const periodMonths = months === 12 ? 3 : 6;
  const perMonth = (value.earn - value.fxCost + value.perkValue - value.fee) / 12;
  const periods = Array.from({ length: 4 }, (_, i) => ({
    index: i,
    net: perMonth * periodMonths + (i === 0 ? value.welcomeValue + value.feeRebate : 0),
  }));
  return { periods, total: perMonth * months + value.welcomeValue + value.feeRebate };
}

/**
 * Pre-tax income you would need to earn to end up with the same money, at
 * your combined marginal rate from the tax calculator. Personal rewards
 * aren't taxed, so $100 of rewards is worth $100 / (1 - rate) of salary.
 */
export function preTaxEquivalent(afterTaxValue: number, marginalRate: number): number {
  if (!(marginalRate >= 0 && marginalRate < 1)) return afterTaxValue;
  return afterTaxValue / (1 - marginalRate);
}

/**
 * Whole days between the date a card was checked (YYYY-MM-DD) and now,
 * counted in Toronto time so the number matches the day people see.
 * Never below zero; null when the date can't be read.
 */
export function daysSince(checkedOn: string, now: Date = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(checkedOn);
  if (!m) return null;
  const checked = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const [y, mo, d] = today.split("-").map(Number);
  const days = Math.round((Date.UTC(y, mo - 1, d) - checked) / 86_400_000);
  return Math.max(0, days);
}

/**
 * Old data stops counting (data refresh plan, section 3; Dimitri said
 * "Start all three" on Dec 18, 2026). A welcome offer counts until its end
 * date; one with no end date counts only while the card was checked within
 * the last 30 days. A card not checked for more than 60 days is stale: it
 * stays in the optimizer, marked, but is never the money check's best card.
 */
export const OFFER_FRESH_DAYS = 30;
export const CARD_FRESH_DAYS = 60;

function torontoDay(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function offerCounts(welcomeEndsOn: string | null, checkedOn: string, now: Date = new Date()): boolean {
  if (welcomeEndsOn) return welcomeEndsOn >= torontoDay(now);
  const d = daysSince(checkedOn, now);
  return d !== null && d <= OFFER_FRESH_DAYS;
}

/**
 * The annual fee on `today` (YYYY-MM-DD): the announced new fee from its start
 * day on, the current fee before it. `upcoming` stays set only while the
 * change is still ahead, so the card list can say when the fee moves.
 */
export function feeOn(
  annualFee: number,
  next: { amount: number | null; from: string | null },
  today: string,
): { fee: number; upcoming: { amount: number; from: string } | null } {
  if (next.amount == null || !next.from || !/^\d{4}-\d{2}-\d{2}$/.test(next.from)) return { fee: annualFee, upcoming: null };
  if (today >= next.from) return { fee: next.amount, upcoming: null };
  return { fee: annualFee, upcoming: { amount: next.amount, from: next.from } };
}

export function isStale(checkedOn: string, now: Date = new Date()): boolean {
  const d = daysSince(checkedOn, now);
  return d === null || d > CARD_FRESH_DAYS;
}
