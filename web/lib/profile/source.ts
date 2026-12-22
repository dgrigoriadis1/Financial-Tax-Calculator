/**
 * Where a figure came from (Dimitri, Dec 21, 2026: "numbers that are automatically
 * pulled by API or by manual entry, all pulled back to one living financial profile").
 * A figure the person typed has no mark. A figure a connection wrote into the profile
 * (lib/connections/engine.ts, connectionChange) carries `linked`: the account it came
 * from and when the provider's data was read. Typing over it makes it the person's own
 * again, so the mark is dropped. A figure Anna works out from the profile is `derived`.
 * Shown under headline figures by components/Figure.tsx.
 */
import { z } from "zod";
import type { Dictionary, Locale } from "../i18n/dictionaries";
import { formatDay } from "../ui/money";
import { cleanText } from "../security/text";

export interface Linked {
  /** The account's name at the provider, like "RBC chequing". */
  from: string;
  /** When the provider's data was read: YYYY-MM-DD or an ISO time. */
  at: string;
}

const AT = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2}))?$/;

/** Reads a stored mark; anything malformed is dropped, so an old or edited profile still loads. */
export const linkedSchema = z
  .object({
    from: z.string().transform((s) => cleanText(s, 40)),
    at: z.string().regex(AT),
  })
  .refine((l) => l.from !== "")
  .optional()
  .catch(undefined);

/** A checked mark, or undefined; used when a connection writes into the profile. */
export const toLinked = (from: string, at: string | undefined): Linked | undefined => (at ? linkedSchema.parse({ from, at }) : undefined);

/** Keeps `linked` on an entry only when it is set, so typed entries keep their old shape. */
export function withLinked<T extends object>(entry: T & { linked?: Linked }): T & { linked?: Linked } {
  const { linked, ...rest } = entry;
  return linked ? { ...(rest as T), linked } : (rest as T);
}

export type FigureSource =
  | { kind: "typed" }
  | { kind: "linked"; from: string; at: string }
  | { kind: "linkedMany"; count: number; at: string }
  | { kind: "mixed"; at: string }
  | { kind: "derived" };

export const TYPED: FigureSource = { kind: "typed" };
/** A figure Anna works out from the profile (take-home, the money check), not one anybody typed. */
export const DERIVED: FigureSource = { kind: "derived" };

/**
 * The source line for a figure built from these profile entries (with a value): typed
 * when none is linked, the one account when all come from it, otherwise how many were
 * linked. The date is the latest read among them.
 */
export function sourceOf(entries: ReadonlyArray<{ linked?: Linked }>): FigureSource {
  const linked = entries.flatMap((e) => (e.linked ? [e.linked] : []));
  if (linked.length === 0) return TYPED;
  const at = linked.map((l) => l.at).sort().at(-1) as string;
  if (linked.length < entries.length) return { kind: "mixed", at };
  const names = new Set(linked.map((l) => l.from.toLowerCase()));
  if (names.size === 1) return { kind: "linked", from: linked[0].from, at };
  return { kind: "linkedMany", count: names.size, at };
}

/** The source line for net worth: every account with a value and every debt with a balance. */
export const worthSource = (assets: ReadonlyArray<{ value: number; linked?: Linked }>, debts: ReadonlyArray<{ balance: number; linked?: Linked }>): FigureSource =>
  sourceOf([...assets.filter((a) => a.value > 0), ...debts.filter((d) => d.balance > 0)]);

/** The source line for a figure worked out from debts (Next $1,000, rate change): typed unless a debt was linked. */
export const debtsSource = (debts: ReadonlyArray<{ balance: number; linked?: Linked }>): FigureSource => sourceOf(debts.filter((d) => d.balance > 0));

const fillIn = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

/**
 * The words of the source line, in the page's language: one plain sentence with no separator
 * character (design decision, Dec 21, 2026: "Linked from TD chequing, updated today"). A read on
 * `today` (YYYY-MM-DD) says "today"; any other day is written out.
 */
export function sourceText(labels: Dictionary["figure"], source: FigureSource, locale: Locale, today?: string): string {
  const when = (at: string) => (today && at.slice(0, 10) === today ? labels.today : fillIn(labels.on, { date: formatDay(at, locale) }));
  switch (source.kind) {
    case "typed":
      return labels.typed;
    case "derived":
      return labels.derived;
    case "linked":
      return fillIn(labels.linked, { account: source.from, when: when(source.at) });
    case "linkedMany":
      return fillIn(labels.linkedMany, { n: String(source.count), when: when(source.at) });
    case "mixed":
      return fillIn(labels.mixed, { when: when(source.at) });
  }
}
