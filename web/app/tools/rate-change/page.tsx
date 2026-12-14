import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { RateChange } from "./RateChange";

export default async function RateChangePage() {
  const { t, locale } = await getDictionary();
  return (
    <>
      <h1>{t.rate.title}</h1>
      <p className="muted"><RichText text={t.rate.intro} /></p>
      <RateChange t={t} locale={locale} />
      <p className="muted"><RichText text={t.rate.nfa} /></p>
    </>
  );
}
