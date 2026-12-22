import Link from "next/link";
import { RichText } from "@/components/RichText";
import { loadCards } from "@/lib/cards/load";
import { getDictionary } from "@/lib/i18n/server";
import { CardOptimizer } from "./CardOptimizer";

export default async function CreditCardsPage() {
  const { t, locale } = await getDictionary();
  const cards = await loadCards(locale);
  return (
    <>
      <h1>{t.cards.title}</h1>
      <p className="muted"><RichText text={t.cards.intro} /></p>
      {cards.length === 0 ? <p className="notice">{t.cards.noData}</p> : <CardOptimizer t={t} locale={locale} cards={cards} />}
      {/* Outside the optimizer so the link shows even when the card list hasn't loaded. */}
      <p className="muted">{t.cards.creditLead} <Link href="/tools/credit-score">{t.stacks.creditOpen}</Link></p>
      <p className="muted"><RichText text={t.cards.disclaimer} /></p>
    </>
  );
}
