import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { loadCards } from "@/lib/cards/load";
import { SummaryView } from "./SummaryView";

export default async function SummaryPage() {
  const { t, locale } = await getDictionary();
  const cards = await loadCards(locale);
  return (
    <>
      <h1>{t.summary.title}</h1>
      <p className="muted"><RichText text={t.summary.intro} /></p>
      <SummaryView t={t} locale={locale} cards={cards} />
    </>
  );
}
