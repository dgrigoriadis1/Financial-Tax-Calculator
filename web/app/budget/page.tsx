import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { LivingBudget } from "./LivingBudget";

export default async function BudgetPage() {
  const { t, locale } = await getDictionary();
  return (
    <>
      <h1>{t.budget.title}</h1>
      <p className="muted"><RichText text={t.budget.intro} /></p>
      <LivingBudget t={t} locale={locale} />
      <p className="muted"><RichText text={t.budget.nfa} /></p>
    </>
  );
}
