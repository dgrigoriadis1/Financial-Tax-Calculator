import { getDictionary } from "@/lib/i18n/server";
import { getUser } from "@/lib/supabase/server";
import { TaxCalculator } from "./TaxCalculator";

export default async function TaxCalculatorPage() {
  const { t, locale } = await getDictionary();
  const { user } = await getUser();
  return (
    <>
      <h1>{t.tax.title}</h1>
      <p className="muted">{t.tax.intro}</p>
      <TaxCalculator t={t} locale={locale} signedIn={Boolean(user)} />
    </>
  );
}
