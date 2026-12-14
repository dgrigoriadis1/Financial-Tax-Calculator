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
  type Member,
  type MyShared,
  type SharedData,
} from "@/lib/household/schema";
import { getUser } from "@/lib/supabase/server";

export interface Household {
  id: string;
  data: SharedData;
  members: Member[];
}

/** The signed-in person's household, or null. Members see nicknames only. */
export async function getHousehold(): Promise<Household | null> {
  const { supabase, user } = await getUser();
  if (!supabase || !user) return null;
  const { data: mine } = await supabase.from("household_members").select("household_id").eq("user_id", user.id).maybeSingle();
  if (!mine) return null;
  const [{ data: home }, { data: rows }] = await Promise.all([
    supabase.from("households").select("id, data").eq("id", mine.household_id).maybeSingle(),
    supabase.from("household_members").select("user_id, nickname, joined_at").eq("household_id", mine.household_id).order("joined_at"),
  ]);
  if (!home) return null;
  return {
    id: home.id,
    data: parseShared(home.data),
    members: (rows ?? []).map((r) => ({ userId: r.user_id, nickname: r.nickname, isMe: r.user_id === user.id })),
  };
}

/** The signed-in person's share of the shared items, for their own budget. */
export async function getMyShared(): Promise<MyShared | null> {
  const { user } = await getUser();
  const home = await getHousehold();
  if (!home || !user) return null;
  return myShared(home.data, home.members.map((m) => m.userId), user.id);
}

export async function createHousehold(nickname: string): Promise<boolean> {
  const { supabase, user } = await getUser();
  if (!supabase || !user) return false;
  const { error } = await supabase.rpc("create_household", { my_nickname: nicknameSchema.parse(String(nickname ?? "")) });
  return !error;
}

/** Makes a one-time invite link. The token is shown once; only its hash is stored. */
export async function makeInvite(): Promise<{ token: string; expires: string } | null> {
  const { supabase, user } = await getUser();
  if (!supabase || !user) return null;
  const token = newFeedToken();
  const { data, error } = await supabase.rpc("create_household_invite", { raw_token: token });
  if (error || typeof data !== "string") return null;
  return { token, expires: data };
}

export async function saveShared(raw: unknown): Promise<boolean> {
  const { supabase, user } = await getUser();
  if (!supabase || !user) return false;
  const home = await getHousehold();
  if (!home) return false;
  const data = cleanForSave(raw, home.members.map((m) => m.userId));
  const { error } = await supabase.from("households").update({ data }).eq("id", home.id);
  return !error;
}

export async function setNickname(nickname: string): Promise<boolean> {
  const { supabase, user } = await getUser();
  if (!supabase || !user) return false;
  const { error } = await supabase
    .from("household_members")
    .update({ nickname: nicknameSchema.parse(String(nickname ?? "")) })
    .eq("user_id", user.id);
  return !error;
}

export async function leaveHousehold(): Promise<boolean> {
  const { supabase, user } = await getUser();
  if (!supabase || !user) return false;
  const { error } = await supabase.rpc("leave_household");
  return !error;
}

export type JoinResult = "joined" | "invalid" | "already" | "full" | "error";

export async function joinHousehold(token: string, nickname: string): Promise<JoinResult> {
  const { supabase, user } = await getUser();
  if (!supabase || !user) return "error";
  if (!INVITE_TOKEN.test(token)) return "invalid";
  const { error } = await supabase.rpc("join_household", { raw_token: token, my_nickname: nicknameSchema.parse(String(nickname ?? "")) });
  (await cookies()).delete(JOIN_COOKIE);
  if (!error) return "joined";
  if (/already/.test(error.message)) return "already";
  if (/full/.test(error.message)) return "full";
  if (/invite not valid/.test(error.message)) return "invalid";
  return "error";
}

/** Signed out: keep the invite for one hour while the person signs in. */
export async function rememberInviteAndSignIn(formData: FormData) {
  const token = String(formData.get("token") ?? "");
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
