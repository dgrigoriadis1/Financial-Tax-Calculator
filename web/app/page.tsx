import { Card } from "@/components/Card";
import Link from "next/link";
import { FirstRunLink } from "@/components/FirstRunLink";
import { HomeStack } from "@/components/HomeStack";
import { OpeningHero } from "@/components/opening/OpeningHero";
import { OpeningPhone } from "@/components/opening/OpeningPhone";
import { OpeningStage } from "@/components/opening/OpeningStage";
import { RichText } from "@/components/RichText";
import { todayIso } from "@/lib/budget/engine";
import { loadCards } from "@/lib/cards/load";
import { getDictionary } from "@/lib/i18n/server";
import { OPENING_CLIPS, OPENING_POSTER } from "@/lib/opening/footage";
import { SAMPLE_PERSON, sampleFigures } from "@/lib/opening/sample";
import { formatMoney } from "@/lib/ui/money";
import { NameLockupSvg } from "@/components/BrandMark";

export default async function HomePage() {
  const { t, locale } = await getDictionary();
  // The first screen's sample figures (design hand-off step 10), from Anna's own engines. Everything but the
  // card parts is worked out at once; the card data streams in after, so it never holds up the first paint.
  const today = todayIso();
  const base = sampleFigures(today, []);
  const full = loadCards(locale).then(
    (cards) => sampleFigures(today, cards),
    () => base,
  );
  return (
    <>
      {/* The first screen (design hand-off step 10). One section, two arrangements (globals.css, lib/ui/layout.ts):
          on phones and an iPad upright, the logo, the phone, then the words; elsewhere the computer hero, with
          the name large, the words low on the left and the stack on the right. Both sit on the same footage and
          wash (OpeningStage), and both logos start as the stack and fold into the name. Start works from the
          first paint. */}
      <OpeningStage clips={OPENING_CLIPS} poster={OPENING_POSTER} labelledBy="opening-slogan">
        <OpeningPhone o={t.opening} locale={locale} base={base} full={full} />
        <div className="hero-name" aria-hidden="true"><NameLockupSvg className="hero-name-svg logo-fold-svg" /></div>
        <div className="opening-words">
          <h1 id="opening-slogan" className="opening-slogan">{t.brand.slogan}</h1>
          <div className="opening-actions">
            <Link className="btn opening-start" href="/start">{t.opening.start}</Link>
            <Link className="btn secondary opening-signin" href="/sign-in"><RichText text={t.opening.signIn} /></Link>
          </div>
          <p className="opening-who"><RichText text={t.opening.sampleWho.split("{income}").join(formatMoney(SAMPLE_PERSON.income, locale))} /></p>
        </div>
        <OpeningHero o={t.opening} locale={locale} base={base} full={full} />
      </OpeningStage>
      <p className="eyebrow">{t.home.eyebrow}</p>
      <h2>{t.home.heading}</h2>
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
