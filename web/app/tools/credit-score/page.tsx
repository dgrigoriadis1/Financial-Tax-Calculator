import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { CreditScore } from "./CreditScore";

export default async function CreditScorePage() {
  const { t, locale } = await getDictionary();
  return (
    <>
      <h1>{t.creditScore.title}</h1>
      <p className="muted"><RichText text={t.creditScore.intro} /></p>
      <CreditScore t={t} locale={locale} />
      <p className="muted"><RichText text={t.creditScore.nfa} /></p>
    </>
  );
}
