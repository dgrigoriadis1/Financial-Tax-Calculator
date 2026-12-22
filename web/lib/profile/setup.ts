/**
 * The first run's setup answers (design team's setup decisions, Dec 21, 2026,
 * anna-design/handoff/step3-setup.md section 2): whether the person pays with a
 * credit card, whether they rent or own their home, whether they have investments
 * or a work pension, and whether they share costs with someone. Each answer turns
 * on the stacks it points to. Kept in the shared profile, like every other answer.
 * An empty string means not answered (skipped, or not asked yet).
 *
 * Who lives with you is no longer asked at the start (Dimitri, Dec 21, 2026: "it might be a
 * waste to ask one on who else is in the household. I think that's something that could come
 * later if you want to add a shared budget ... or you want to add savings for a kid"). The
 * household is added where it matters (Benefits, Family, the shared budget); `family` stays so
 * answers saved before the change still read, and is worked out from the household otherwise.
 */

export const SETUP_CARDS = ["yes", "no"] as const;
export const SETUP_FAMILY = ["alone", "partner", "kids", "both"] as const;
/** Rent, own with a mortgage, own with no mortgage, or live with family. */
export const SETUP_HOUSING = ["rent", "mortgage", "owned", "family"] as const;
export const SETUP_INVEST = ["investments", "pension", "both", "neither"] as const;
export const SETUP_SHARES = ["yes", "no"] as const;

export interface SetupAnswers {
  /** Pays with a credit card. */
  cards: (typeof SETUP_CARDS)[number] | "";
  /** Who else is in the household: no one, a partner, children, or a partner and children. */
  family: (typeof SETUP_FAMILY)[number] | "";
  /** Rents, owns with a mortgage, owns with no mortgage, or lives with family. */
  housing: (typeof SETUP_HOUSING)[number] | "";
  /** Investments, a pension through work, both, or neither. */
  invest: (typeof SETUP_INVEST)[number] | "";
  /** Shares costs (rent, bills) with someone. */
  shares: (typeof SETUP_SHARES)[number] | "";
}

export const EMPTY_SETUP: SetupAnswers = { cards: "", family: "", housing: "", invest: "", shares: "" };

const pick = <T extends string>(list: readonly T[], v: unknown): T | "" => (typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : "");

/** Reads stored answers safely: anything unknown reads as not answered. */
export function parseSetup(raw: unknown): SetupAnswers {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return { cards: pick(SETUP_CARDS, r.cards), family: pick(SETUP_FAMILY, r.family), housing: pick(SETUP_HOUSING, r.housing), invest: pick(SETUP_INVEST, r.invest), shares: pick(SETUP_SHARES, r.shares) };
}

/** The household answer the profile's household already gives: a partner, children, both, or nothing known. */
export function familyFrom(h: { partner: boolean; childrenUnder6: number; children6to17: number }): SetupAnswers["family"] {
  const kids = h.childrenUnder6 + h.children6to17 > 0;
  return h.partner && kids ? "both" : h.partner ? "partner" : kids ? "kids" : "";
}

/** True when the answer says there's a partner or children at home. */
export const hasFamily = (s: SetupAnswers) => s.family === "partner" || s.family === "kids" || s.family === "both";
/** True when the answer says there are investments. */
export const hasInvestments = (s: SetupAnswers) => s.invest === "investments" || s.invest === "both";
/** True when the answer says there are investments or a work pension. */
export const plansRetirement = (s: SetupAnswers) => s.invest === "investments" || s.invest === "pension" || s.invest === "both";

/** The answer after the person says they have investments: a work pension stays, as Both. */
export const withInvestments = (s: SetupAnswers): SetupAnswers => ({ ...s, invest: s.invest === "pension" || s.invest === "both" ? "both" : "investments" });
