import { RichText } from "@/components/RichText";
import { loadCards } from "@/lib/cards/load";
import { getDictionary } from "@/lib/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getUser } from "@/lib/supabase/server";
import { FirstRun } from "./FirstRun";

/** First run (docs/design/onboarding.md): short skippable screens, one question each, that fill the shared profile and end on the money check. */
export default async function StartPage() {
  const { t, locale } = await getDictionary();
  const [{ user }, cards] = await Promise.all([getUser(), loadCards(locale)]);
  return (
    <>
      <h1>{t.start.title}</h1>
      <p className="muted"><RichText text={t.start.intro} /></p>
      <FirstRun t={t} locale={locale} signedIn={Boolean(user)} canSave={isSupabaseConfigured()} cards={cards} />
    </>
  );
}
