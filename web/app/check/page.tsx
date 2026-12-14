import { RichText } from "@/components/RichText";
import { loadCards } from "@/lib/cards/load";
import { getDictionary } from "@/lib/i18n/server";
import { MoneyCheck } from "./MoneyCheck";

export default async function MoneyCheckPage() {
  const { t, locale } = await getDictionary();
  const cards = await loadCards(locale);
  return (
    <>
      <h1>{t.check.title}</h1>
      <p className="muted"><RichText text={t.check.intro} /></p>
      <MoneyCheck t={t} locale={locale} cards={cards} />
      <p className="muted"><RichText text={t.check.nfa} /></p>
    </>
  );
}
