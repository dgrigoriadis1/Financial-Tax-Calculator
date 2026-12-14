"use server";

import { revalidatePath } from "next/cache";
import { calculateTax, type TaxInputs } from "@/lib/tax/engine";
import { DEFAULT_TAX_YEAR } from "@/lib/tax/years";
import { saveScenarioSchema } from "@/lib/tax/schema";
import { getUser } from "@/lib/supabase/server";

export type SaveResult = { ok: true } | { ok: false; reason: "signed_out" | "invalid" | "error" };

/** Saves an estimate for the signed-in user. The result is recomputed on the server, never trusted from the browser. */
export async function saveScenario(name: string, inputs: unknown): Promise<SaveResult> {
  const parsed = saveScenarioSchema.safeParse({ name, inputs });
  if (!parsed.success) return { ok: false, reason: "invalid" };

  const { supabase, user } = await getUser();
  if (!supabase || !user) return { ok: false, reason: "signed_out" };

  const cleanInputs = parsed.data.inputs as unknown as TaxInputs;
  const result = calculateTax(cleanInputs);
  const { error } = await supabase.from("tax_scenarios").insert({
    user_id: user.id,
    name: parsed.data.name,
    tax_year: cleanInputs.year ?? DEFAULT_TAX_YEAR,
    province: cleanInputs.province,
    inputs: cleanInputs,
    result,
  });
  if (error) return { ok: false, reason: "error" };
  revalidatePath("/account");
  return { ok: true };
}
