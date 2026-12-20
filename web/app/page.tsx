import Link from "next/link";
import { HomeStack } from "@/components/HomeStack";
import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";

export default async function HomePage() {
  const { t } = await getDictionary();
  return (
    <>
      <p className="eyebrow">{t.home.eyebrow}</p>
      <h1>{t.home.heading}</h1>
      <p style={{ maxWidth: 640, fontSize: "1.1rem" }}><RichText text={t.home.lead} /></p>
      <div className="btn-row">
        <Link className="btn" href="/check">{t.home.ctaCheck}</Link>
        <Link className="btn secondary" href="/dashboard">{t.nav.dashboard}</Link>
        <Link className="btn secondary" href="/sign-in">{t.home.ctaAccount}</Link>
      </div>
      <HomeStack t={t} />
      <h2>{t.home.toolsHeading}</h2>
      <div className="cards">
        <div className="card">
          <h3>{t.nav.budget}</h3>
          <p><RichText text={t.budget.intro} /></p>
          <Link href="/budget">{t.budget.title}</Link>
        </div>
        <div className="card">
          <h3>{t.nav.savingsRoom}</h3>
          <p><RichText text={t.room.intro} /></p>
          <Link href="/tools/savings-room">{t.room.title}</Link>
        </div>
        <div className="card">
          <h3>{t.home.taxTitle}</h3>
          <p>{t.home.taxBody}</p>
          <Link href="/tools/tax-calculator">{t.home.ctaTax}</Link>
        </div>
        <div className="card">
          <h3>{t.home.cardsTitle}</h3>
          <p>{t.home.cardsBody}</p>
          <Link href="/tools/credit-cards">{t.home.ctaCards}</Link>
        </div>
      </div>
    </>
  );
}
