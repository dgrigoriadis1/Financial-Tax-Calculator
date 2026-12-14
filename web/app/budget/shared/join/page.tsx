import { cookies } from "next/headers";
import Link from "next/link";
import { RichText } from "@/components/RichText";
import { INVITE_TOKEN, JOIN_COOKIE } from "@/lib/household/schema";
import { getDictionary } from "@/lib/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getUser } from "@/lib/supabase/server";
import { rememberInviteAndSignIn } from "../actions";
import { JoinForm } from "./JoinForm";

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { t } = await getDictionary();
  const { user } = await getUser();
  const { token: fromLink } = await searchParams;
  // The token comes from the link, or from the cookie kept while the person signed in.
  const raw = typeof fromLink === "string" ? fromLink : ((await cookies()).get(JOIN_COOKIE)?.value ?? "");
  const token = INVITE_TOKEN.test(raw) ? raw : "";
  return (
    <>
      <h1>{t.shared.joinTitle}</h1>
      <p className="muted"><RichText text={t.shared.joinBody} /></p>
      {!isSupabaseConfigured() ? (
        <p className="notice">{t.auth.notConfigured}</p>
      ) : !token ? (
        <p className="notice">{t.shared.joinInvalid}</p>
      ) : !user ? (
        <form action={rememberInviteAndSignIn}>
          <input type="hidden" name="token" value={token} />
          <p>{t.shared.joinSignInFirst}</p>
          <button className="btn" type="submit">{t.shared.signIn}</button>
        </form>
      ) : (
        <JoinForm t={t} token={token} />
      )}
      <p><Link href="/budget">{t.shared.back}</Link></p>
    </>
  );
}
