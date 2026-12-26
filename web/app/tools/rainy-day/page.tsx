import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { loadOffers } from "@/lib/accounts/loadOffers";
import { offersOfKind } from "@/lib/accounts/offers";
import { NewClientOffers } from "@/components/NewClientOffers";
import { RainyDayFund } from "./RainyDayFund";

export default async function RainyDayPage() {
  const { t, locale } = await getDictionary();
  // Where opening an account comes up: the new-client offers of this kind open today (idea 56).
  const offers = offersOfKind(await loadOffers(locale), ["savings", "chequing", "bundle"]);
  return (
    <>
      <h1>{t.rainy.title}</h1>
      <p className="muted"><RichText text={t.rainy.intro} /></p>
      <RainyDayFund t={t} locale={locale} />
      <NewClientOffers t={t} locale={locale} offers={offers} heading={t.worth.offers.savingsHeading} showBank level={3} />
      <p className="muted"><RichText text={t.rainy.nfa} /></p>
    </>
  );
}
