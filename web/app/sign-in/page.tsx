import { redirect } from "next/navigation";
import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getUser } from "@/lib/supabase/server";
import { SignInForm } from "./SignInForm";

export default async function SignInPage() {
  const { t } = await getDictionary();
  const { user } = await getUser();
  if (user) redirect("/account");
  return (
    <>
      <h1><RichText text={t.auth.title} /></h1>
      {isSupabaseConfigured() ? (
        <>
          <p className="muted">{t.auth.body}</p>
          <SignInForm t={t} />
        </>
      ) : (
        <p className="notice">{t.auth.notConfigured}</p>
      )}
    </>
  );
}
