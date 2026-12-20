"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getUser } from "@/lib/supabase/server";

export async function deleteScenario(formData: FormData) {
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const { supabase, user } = await getUser();
  if (!supabase || !user) return;
  // Row-level security also limits this to the user's own rows.
  await supabase.from("tax_scenarios").delete().eq("id", id.data).eq("user_id", user.id);
  revalidatePath("/account");
}

/** Deletes the signed-in person's account and every row that belongs to it, then ends the session. */
export async function deleteMyAccount(): Promise<boolean> {
  const { supabase, user } = await getUser();
  if (!supabase || !user) return false;
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return false;
  // The user is gone; clearing the session cookie is all that's left.
  await supabase.auth.signOut().catch(() => {});
  return true;
}
