import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getUser } from "@/lib/supabase/server";
import { FirstRun } from "./FirstRun";

/** First run (docs/design/onboarding.md): a few skippable screens that set up stacks and goals in the shared profile. */
export default async function StartPage() {
  const { t, locale } = await getDictionary();
  const { user } = await getUser();
  return (
    <>
      <h1>{t.start.title}</h1>
      <p className="muted"><RichText text={t.start.intro} /></p>
      <FirstRun t={t} locale={locale} signedIn={Boolean(user)} canSave={isSupabaseConfigured()} />
    </>
  );
}
