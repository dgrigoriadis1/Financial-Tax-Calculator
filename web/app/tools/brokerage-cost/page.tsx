import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { loadOffers } from "@/lib/accounts/loadOffers";
import { offersOfKind } from "@/lib/accounts/offers";
import { NewClientOffers } from "@/components/NewClientOffers";
import { BrokerageCost } from "./BrokerageCost";

export default async function BrokerageCostPage() {
  const { t, locale } = await getDictionary();
  // Where opening an account comes up: the new-client offers of this kind open today (idea 56).
  const offers = offersOfKind(await loadOffers(locale), ["brokerage", "transfer", "bundle"]);
  return (
    <>
      <h1>{t.brokerage.title}</h1>
      <p className="muted"><RichText text={t.brokerage.intro} /></p>
      <BrokerageCost t={t} locale={locale} />
      <NewClientOffers t={t} locale={locale} offers={offers} heading={t.worth.offers.brokerageHeading} showBank level={3} />
      <p className="muted"><RichText text={t.brokerage.nfa} /></p>
    </>
  );
}
