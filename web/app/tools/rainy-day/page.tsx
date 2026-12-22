import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { RainyDayFund } from "./RainyDayFund";

export default async function RainyDayPage() {
  const { t, locale } = await getDictionary();
  return (
    <>
      <h1>{t.rainy.title}</h1>
      <p className="muted"><RichText text={t.rainy.intro} /></p>
      <RainyDayFund t={t} locale={locale} />
      <p className="muted"><RichText text={t.rainy.nfa} /></p>
    </>
  );
}
