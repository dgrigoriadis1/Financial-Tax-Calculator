import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { BrokerageCost } from "./BrokerageCost";

export default async function BrokerageCostPage() {
  const { t, locale } = await getDictionary();
  return (
    <>
      <h1>{t.brokerage.title}</h1>
      <p className="muted"><RichText text={t.brokerage.intro} /></p>
      <BrokerageCost t={t} locale={locale} />
      <p className="muted"><RichText text={t.brokerage.nfa} /></p>
    </>
  );
}
