"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { newFeedToken } from "@/lib/calendar/ics";
import {
  INVITE_TOKEN,
  JOIN_COOKIE,
  cleanForSave,
  myShared,
  nicknameSchema,
  parseShared,
  parseSharedWorth,
  saveRefusal,
  type Member,
  type MyShared,
  type SaveRefusal,
  type SharedData,
} from "@/lib/household/schema";
import { memberRefusal, refusalFrom, refused, type ActionResult, type Refused } from "@/lib/household/refusals";
import { getUser } from "@/lib/supabase/server";
import { logEvent } from "@/lib/audit";

type Db = NonNullable<Awaited<ReturnType<typeof getUser>>["supabase"]>;

export interface Household {
  id: string;
  data: SharedData;
  members: Member[];
  /** When the shared items were last saved, to catch two people saving at once. */
  updatedAt: string;
}

/** The signed-in person's household, or null. Members see nicknames only. */
export async function getHousehold(): Promise<Household | null> {
  const { supabase, user } = await getUser();
  if (!supabase || !user) return null;
  const { data: mine } = await supabase.from("household_members").select("household_id").eq("user_id", user.id).maybeSingle();
  if (!mine) return null;
  const [{ data: home }, { data: rows }] = await Promise.all([
    supabase.from("households").select("id, data, updated_at").eq("id", mine.household_id).maybeSingle(),
    supabase.from("household_members").select("user_id, nickname, joined_at, can_edit, shared_worth").eq("household_id", mine.household_id).order("joined_at"),
  ]);
  if (!home) return null;
  return {
    id: home.id,
    data: parseShared(home.data),
    members: (rows ?? []).map((r) => ({ userId: r.user_id, nickname: r.nickname, isMe: r.user_id === user.id, canEdit: r.can_edit !== false, worth: parseSharedWorth(r.shared_worth) })),
    updatedAt: String(home.updated_at),
  };
}

/** The signed-in person's share of the shared items, for their own budget. */
export async function getMyShared(): Promise<MyShared | null> {
  const { user } = await getUser();
  const home = await getHousehold();
  if (!home || !user) return null;
  return myShared(home.data, home.members.map((m) => m.userId), user.id);
}

/** The signed-in person's membership row, or null when they're in no shared budget. */
async function membership(supabase: Db, userId: string): Promise<{ canEdit: boolean } | null> {
  const { data } = await supabase.from("household_members").select("can_edit").eq("user_id", userId).maybeSingle();
  return data ? { canEdit: data.can_edit !== false } : null;
}

/**
 * Signs in, membership and (when `needsEdit`) the right to change the shared budget, checked
 * before an action runs, so the page can say exactly why it didn't happen (lib/household/refusals.ts).
 */
async function ready(needsEdit = false): Promise<{ supabase: Db; userId: string } | Refused> {
  const { supabase, user } = await getUser();
  if (!supabase) return refused("error");
  if (!user) return refused("signedOut");
  const why = memberRefusal({ signedIn: true, member: await membership(supabase, user.id), needsEdit });
  return why ? refused(why) : { supabase, userId: user.id };
}

export async function createHousehold(nickname: string): Promise<ActionResult> {
  const { supabase, user } = await getUser();
  if (!supabase) return refused("error");
  if (!user) return refused("signedOut");
  const { error } = await supabase.rpc("create_household", { my_nickname: nicknameSchema.parse(String(nickname ?? "")) });
  if (error) return refused(refusalFrom(error.message));
  await logEvent(supabase, "household_created");
  return { ok: true };
}

/** Makes a one-time invite link. The token is shown once; only its hash is stored. */
export async function makeInvite(): Promise<{ ok: true; token: string; expires: string } | Refused> {
  const can = await ready(true);
  if ("ok" in can) return can;
  const token = newFeedToken();
  const { data, error } = await can.supabase.rpc("create_household_invite", { raw_token: token });
  if (error) return refused(refusalFrom(error.message));
  if (typeof data !== "string") return refused("error");
  await logEvent(can.supabase, "invite_created");
  return { ok: true, token, expires: data };
}

export type SaveResult = { ok: true; updatedAt: string } | { ok: false; reason: SaveRefusal | "error" | "network" };

/**
 * Saves the shared items, but only if nobody else saved since `seenUpdatedAt`,
 * so one person's save never quietly wipes out another's. A person removed from the
 * shared budget, or made look-only, while their page was open is refused with that reason,
 * and nothing is half saved (docs/RESILIENCE.md case 12).
 */
export async function saveShared(raw: unknown, seenUpdatedAt: string): Promise<SaveResult> {
  const { supabase, user } = await getUser();
  if (!supabase) return { ok: false, reason: "error" };
  if (!user) return { ok: false, reason: "signedOut" };
  const home = await getHousehold();
  const refused = saveRefusal({ signedIn: true, home, seenUpdatedAt });
  if (refused || !home) return { ok: false, reason: refused ?? "removed" };
  const data = cleanForSave(raw, home.members.map((m) => m.userId));
  const { data: rows, error } = await supabase
    .from("households")
    .update({ data })
    .eq("id", home.id)
    .eq("updated_at", home.updatedAt)
    .select("updated_at");
  if (error) return { ok: false, reason: "error" };
  if (!rows || rows.length === 0) {
    // Nothing was written: someone saved first, or access changed in between. Say which.
    const now = await getHousehold();
    return { ok: false, reason: saveRefusal({ signedIn: true, home: now, seenUpdatedAt: "" }) ?? "conflict" };
  }
  return { ok: true, updatedAt: String(rows[0].updated_at) };
}

/** Lets a member change the shared items, or makes them look only. One person always keeps it up. */
export async function setMemberCanEdit(memberId: string, allowed: boolean): Promise<ActionResult> {
  if (typeof memberId !== "string" || !/^[0-9a-f-]{36}$/i.test(memberId)) return refused("error");
  const can = await ready(true);
  if ("ok" in can) return can;
  const { error } = await can.supabase.rpc("set_member_can_edit", { member: memberId, allowed: allowed === true });
  if (error) return refused(refusalFrom(error.message));
  await logEvent(can.supabase, "member_access_changed");
  return { ok: true };
}

export async function setNickname(nickname: string): Promise<ActionResult> {
  const can = await ready();
  if ("ok" in can) return can;
  const { error } = await can.supabase
    .from("household_members")
    .update({ nickname: nicknameSchema.parse(String(nickname ?? "")) })
    .eq("user_id", can.userId);
  return error ? refused("error") : { ok: true };
}

/** Shares the signed-in member's own net worth totals with their household, or stops sharing (null). */
export async function shareMyWorth(raw: unknown): Promise<ActionResult> {
  const worth = raw == null ? null : parseSharedWorth(raw);
  if (raw != null && !worth) return refused("error");
  const can = await ready();
  if ("ok" in can) return can;
  const { error } = await can.supabase.from("household_members").update({ shared_worth: worth }).eq("user_id", can.userId);
  if (error) return refused("error");
  await logEvent(can.supabase, worth ? "worth_shared" : "worth_unshared");
  return { ok: true };
}

/** Leaving a shared budget you're already out of counts as done: that's what you wanted. */
export async function leaveHousehold(): Promise<ActionResult> {
  const { supabase, user } = await getUser();
  if (!supabase) return refused("error");
  if (!user) return refused("signedOut");
  const { error } = await supabase.rpc("leave_household");
  if (error) return refused(refusalFrom(error.message));
  await logEvent(supabase, "household_left");
  return { ok: true };
}

export async function joinHousehold(token: string, nickname: string): Promise<ActionResult> {
  const { supabase, user } = await getUser();
  if (!supabase) return refused("error");
  if (!user) return refused("signedOut");
  // A string of the exact shape only: an array like ["<64 hex>"] would pass a test on its text form.
  // The database checks the token's hash, that it's unused and that it hasn't run out.
  if (typeof token !== "string" || !INVITE_TOKEN.test(token)) return refused("inviteUsed");
  const { error } = await supabase.rpc("join_household", { raw_token: token, my_nickname: nicknameSchema.parse(String(nickname ?? "")) });
  (await cookies()).delete(JOIN_COOKIE);
  if (error) return refused(refusalFrom(error.message));
  await logEvent(supabase, "household_joined");
  return { ok: true };
}

/** Signed out: keep the invite for one hour while the person signs in. */
export async function rememberInviteAndSignIn(formData: FormData) {
  const raw = formData.get("token");
  const token = typeof raw === "string" ? raw : "";
  if (INVITE_TOKEN.test(token)) {
    (await cookies()).set(JOIN_COOKIE, token, {
      path: "/",
      maxAge: 60 * 60,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
  }
  redirect("/sign-in");
}
