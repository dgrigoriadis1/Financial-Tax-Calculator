import { Card } from "@/components/Card";
import Link from "next/link";
import { FirstRunLink } from "@/components/FirstRunLink";
import { HomeStack } from "@/components/HomeStack";
import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";

export default async function HomePage() {
  const { t } = await getDictionary();
  return (
    <>
      <p className="slogan">{t.brand.slogan}</p>
      <p className="eyebrow">{t.home.eyebrow}</p>
      <h1 className="display">{t.home.heading}</h1>
      <p className="lead"><RichText text={t.home.lead} /></p>
      <FirstRunLink t={t} />
      <div className="btn-row">
        <Link className="btn" href="/check">{t.home.ctaCheck}</Link>
        <Link className="btn secondary" href="/dashboard">{t.nav.dashboard}</Link>
        <Link className="btn secondary" href="/sign-in">{t.home.ctaAccount}</Link>
      </div>
      <HomeStack t={t} />
      <h2>{t.home.toolsHeading}</h2>
      <div className="cards">
        <Card>
          <h3>{t.nav.budget}</h3>
          <p><RichText text={t.budget.intro} /></p>
          <Link href="/budget">{t.budget.title}</Link>
        </Card>
        <Card>
          <h3>{t.nav.savingsRoom}</h3>
          <p><RichText text={t.room.intro} /></p>
          <Link href="/tools/savings-room">{t.room.title}</Link>
        </Card>
        <Card>
          <h3>{t.home.taxTitle}</h3>
          <p>{t.home.taxBody}</p>
          <Link href="/tools/tax-calculator">{t.home.ctaTax}</Link>
        </Card>
        <Card>
          <h3>{t.home.cardsTitle}</h3>
          <p>{t.home.cardsBody}</p>
          <Link href="/tools/credit-cards">{t.home.ctaCards}</Link>
        </Card>
      </div>
    </>
  );
}
