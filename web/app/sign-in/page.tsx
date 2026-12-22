import { redirect } from "next/navigation";
import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getUser } from "@/lib/supabase/server";
import { SignInForm } from "./SignInForm";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ link?: string }> }) {
  const { t } = await getDictionary();
  const { link } = await searchParams;
  const { user } = await getUser();
  if (user) redirect("/account");
  return (
    <>
      <p className="slogan">{t.brand.slogan}</p>
      <h1><RichText text={t.auth.title} /></h1>
      {isSupabaseConfigured() ? (
        <>
          {link === "expired" && <p className="notice" role="status">{t.auth.linkExpired}</p>}
          <p className="muted">{t.auth.body}</p>
          <SignInForm t={t} />
        </>
      ) : (
        <p className="notice">{t.auth.notConfigured}</p>
      )}
    </>
  );
}
