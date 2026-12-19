import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { BenefitsCheck } from "./BenefitsCheck";
import { StudentLoanCheck } from "./StudentLoanCheck";

export default async function BenefitsPage() {
  const { t, locale } = await getDictionary();
  return (
    <>
      <h1>{t.benefits.title}</h1>
      <p className="muted"><RichText text={t.benefits.intro} /></p>
      <BenefitsCheck t={t} locale={locale} />
      <StudentLoanCheck t={t} locale={locale} />
      <p className="muted"><RichText text={t.benefits.nfa} /></p>
    </>
  );
}
