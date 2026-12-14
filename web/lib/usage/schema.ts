import { z } from "zod";

/** Tools whose results can be counted. Matches the check on public.check_counts. */
export const COUNTED_TOOLS = ["money_check", "tax", "cards", "benefits"] as const;
export type CountedTool = (typeof COUNTED_TOOLS)[number];

/** What a count records: a result shown, or the answer to "Was this useful?". */
export const COUNT_EVENTS = ["result", "useful", "not_useful"] as const;
export type CountEvent = (typeof COUNT_EVENTS)[number];

/** The only things a count may carry. No amounts, no ids, nothing about the person. */
export const countSchema = z
  .object({
    tool: z.enum(COUNTED_TOOLS),
    event: z.enum(COUNT_EVENTS),
  })
  .strict();

/** Page each tool's results live on, for the "Tell us what was missing" link. */
export const TOOL_PAGES: Record<CountedTool, string> = {
  money_check: "/check",
  tax: "/tools/tax-calculator",
  cards: "/tools/credit-cards",
  benefits: "/tools/benefits",
};
