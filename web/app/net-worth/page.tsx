import Link from "next/link";
import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { NetWorthView } from "./NetWorthView";
import { HouseholdWorth } from "./HouseholdWorth";
import { CurrencyCost } from "./CurrencyCost";
import { getHousehold } from "@/app/budget/shared/actions";

export default async function NetWorthPage() {
  const { t, locale } = await getDictionary();
  const home = await getHousehold();
  const members = home ? home.members.map((m) => ({ nickname: m.nickname, isMe: m.isMe, worth: m.worth })) : null;
  return (
    <>
      <h1>{t.worth.title}</h1>
      <p className="muted"><RichText text={t.worth.intro} /></p>
      <NetWorthView t={t} locale={locale} />
      <CurrencyCost t={t} locale={locale} />
      <p><Link href="/tools/pension-timing">{t.pensions.open}</Link></p>
      <HouseholdWorth t={t} locale={locale} members={members} />
      <p className="muted"><RichText text={t.worth.nfa} /></p>
    </>
  );
}
