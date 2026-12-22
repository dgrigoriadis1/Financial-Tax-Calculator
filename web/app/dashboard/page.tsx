import { RichText } from "@/components/RichText";
import { loadCards } from "@/lib/cards/load";
import { getDictionary } from "@/lib/i18n/server";
import { DashboardView } from "./DashboardView";

export default async function DashboardPage() {
  const { t, locale } = await getDictionary();
  const cards = await loadCards(locale);
  return (
    <>
      <p className="slogan">{t.brand.slogan}</p>
      <h1>{t.dash.title}</h1>
      <p className="muted"><RichText text={t.dash.intro} /></p>
      <DashboardView t={t} locale={locale} cards={cards} />
      <p className="muted"><RichText text={t.dash.nfa} /></p>
    </>
  );
}
