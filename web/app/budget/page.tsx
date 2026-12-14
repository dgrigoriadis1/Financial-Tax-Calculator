import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { getUser } from "@/lib/supabase/server";
import { LivingBudget } from "./LivingBudget";
import { CalendarFeed } from "./CalendarFeed";

export default async function BudgetPage() {
  const { t, locale } = await getDictionary();
  const { user } = await getUser();
  return (
    <>
      <h1>{t.budget.title}</h1>
      <p className="muted"><RichText text={t.budget.intro} /></p>
      <LivingBudget t={t} locale={locale} />
      <CalendarFeed t={t} locale={locale} signedIn={Boolean(user)} />
      <p className="muted"><RichText text={t.budget.nfa} /></p>
    </>
  );
}
