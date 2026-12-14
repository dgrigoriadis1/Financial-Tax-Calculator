import Link from "next/link";
import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getUser } from "@/lib/supabase/server";
import { getHousehold } from "./actions";
import { SharedBudget } from "./SharedBudget";

export default async function SharedBudgetPage() {
  const { t, locale } = await getDictionary();
  const { user } = await getUser();
  const household = user ? await getHousehold() : null;
  return (
    <>
      <h1>{t.shared.title}</h1>
      <p className="muted"><RichText text={t.shared.intro} /></p>
      {!isSupabaseConfigured() ? (
        <p className="notice">{t.auth.notConfigured}</p>
      ) : !user ? (
        <p><Link href="/sign-in">{t.shared.signIn}</Link></p>
      ) : (
        <SharedBudget key={household?.id ?? "none"} t={t} locale={locale} household={household} />
      )}
      <p><Link href="/budget">{t.shared.back}</Link></p>
    </>
  );
}
