import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { PensionTiming } from "./PensionTiming";

export default async function PensionTimingPage() {
  const { t, locale } = await getDictionary();
  return (
    <>
      <h1>{t.pensions.title}</h1>
      <p className="muted"><RichText text={t.pensions.intro} /></p>
      <PensionTiming t={t} locale={locale} />
      <p className="muted"><RichText text={t.pensions.nfa} /></p>
    </>
  );
}
