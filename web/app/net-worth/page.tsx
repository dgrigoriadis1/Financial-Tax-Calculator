import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { NetWorthView } from "./NetWorthView";

export default async function NetWorthPage() {
  const { t, locale } = await getDictionary();
  return (
    <>
      <h1>{t.worth.title}</h1>
      <p className="muted"><RichText text={t.worth.intro} /></p>
      <NetWorthView t={t} locale={locale} />
      <p className="muted"><RichText text={t.worth.nfa} /></p>
    </>
  );
}
