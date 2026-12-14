import { z } from "zod";
import { EMPTY_INPUTS, type TaxInputs } from "./engine";
import { PROVINCE_CODES } from "./provinces";
import { TAX_YEARS } from "./years";

const amount = z.number().finite().min(0).max(1_000_000_000);

const numericKeys = Object.keys(EMPTY_INPUTS).filter(
  (k) => k !== "province" && k !== "provCredits",
) as Array<keyof Omit<TaxInputs, "province" | "provCredits" | "year">>;

const numericShape = Object.fromEntries(numericKeys.map((k) => [k, amount.default(0)])) as Record<
  (typeof numericKeys)[number],
  ReturnType<typeof amount.default>
>;

/** Validates calculator inputs arriving from the browser before they touch the database. */
export const taxInputsSchema = z
  .object({
    province: z.enum(PROVINCE_CODES as [string, ...string[]]),
    year: z.number().refine((n) => (TAX_YEARS as readonly number[]).includes(n)).optional(),
    provCredits: z.record(z.string().regex(/^[a-zA-Z]{1,40}$/), amount).default({}),
    ...numericShape,
  })
  .strict();

export const saveScenarioSchema = z.object({
  name: z.string().trim().min(1).max(80),
  inputs: taxInputsSchema,
});

export function parseTaxInputs(value: unknown): TaxInputs {
  return taxInputsSchema.parse(value) as unknown as TaxInputs;
}
