import Link from "next/link";
import { setLocale, signOut } from "@/app/actions";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { HeaderTitle } from "./HeaderTitle";
import { NavToggle } from "./NavToggle";
import { BrandLockup } from "./BrandLockup";
import { BRAND_NAME } from "@/lib/ui/brand";
import { PageSearch } from "./PageSearch";
import { HideAmountsToggle } from "@/lib/ui/HideAmounts";

/**
 * The one and only site navigation. Every page gets it from app/layout.tsx,
 * so it is identical everywhere by construction. On phones the floating tab bar
 * (components/TabPill.tsx) carries Dashboard, Budget, Money check and Profile, so the Menu
 * hides those four ("in-pill") and keeps the rest: settings, search, hide amounts,
 * sign in or out and the language.
 *
 * On the first screen's computer hero the same bar slims to a glass pill (R&R backlog 37): only the items marked
 * .hero-bar show there, which is four links (Dashboard, Money check, Budget, Credit cards), Sign in or out, and two
 * buttons, search and the language (app/globals.css, MEDIA.hero). Keep it to four links.
 */
export function SiteHeader({ t, locale, signedIn }: { t: Dictionary; locale: Locale; signedIn: boolean }) {
  return (
    <header className="site-header">
      <div className="wrap header-row">
        {/* The name logo (stacked A + "nna") is drawn, so the link is named by hidden text: the name it shows, then where it goes (WCAG 2.5.3). */}
        <Link href="/" className="logo">
          <BrandLockup />
          <span className="visually-hidden">{`${BRAND_NAME}, ${t.nav.home}`}</span>
        </Link>
        <HeaderTitle />
        <NavToggle label={t.nav.menu}>
          <ul className="nav-list" id="site-nav-list">
            <li className="in-pill hero-bar"><Link href="/dashboard">{t.nav.dashboard}</Link></li>
            <li className="in-pill hero-bar"><Link href="/check">{t.nav.moneyCheck}</Link></li>
            <li className="in-pill hero-bar"><Link href="/budget">{t.nav.budget}</Link></li>
            {/* Profile, as on the phone's tab bar; the quick tour's last tip lights it up on computers (design step 9). */}
            <li className="in-pill"><Link href="/profile" data-tour="profile">{t.tabs.profile}</Link></li>
            <li><Link href="/tools/savings-room">{t.nav.savingsRoom}</Link></li>
            <li><Link href="/tools/benefits">{t.nav.benefits}</Link></li>
            <li><Link href="/tools/tax-calculator">{t.nav.taxCalculator}</Link></li>
            <li className="hero-bar"><Link href="/tools/credit-cards">{t.nav.creditCards}</Link></li>
            <li><Link href="/settings">{t.nav.settings}</Link></li>
            <li className="hero-bar">
              <PageSearch
                label={t.nav.search}
                placeholder={t.nav.searchPlaceholder}
                empty={t.nav.searchEmpty}
                close={t.nav.close}
                shortcut={{ apple: t.nav.shortcutApple, other: t.nav.shortcutOther }}
                pages={[
                  { href: "/dashboard", label: t.nav.dashboard },
                  { href: "/start", label: t.start.title },
                  { href: "/check", label: t.nav.moneyCheck },
                  { href: "/budget", label: t.nav.budget },
                  { href: "/budget/statement", label: t.nav.statement },
                  { href: "/budget/shared", label: t.nav.sharedBudget },
                  { href: "/tools/savings-room", label: t.nav.savingsRoom },
                  { href: "/tools/benefits", label: t.nav.benefits },
                  { href: "/tools/tax-calculator", label: t.nav.taxCalculator },
                  { href: "/tools/credit-cards", label: t.nav.creditCards },
                  { href: "/tools/rate-change", label: t.nav.rateChange },
                  { href: "/tools/next-1000", label: t.nav.next1000 },
                  { href: "/tools/credit-score", label: t.nav.creditScore },
                  { href: "/tools/rainy-day", label: t.nav.rainyDay },
                  { href: "/tools/new-place", label: t.nav.newPlace },
                  { href: "/tools/brokerage-cost", label: t.nav.brokerageCost },
                  { href: "/tools/tax-notice", label: t.nav.taxNotice },
                  { href: "/tools/pension-timing", label: t.nav.pensionTiming },
                  { href: "/net-worth", label: t.nav.netWorth },
                  { href: "/family", label: t.family.title },
                  { href: "/connections", label: t.connections.title },
                  { href: "/tools/capital-gains", label: t.nav.capitalGains },
                  { href: "/summary", label: t.summary.link },
                  { href: "/settings", label: t.nav.settings },
                  { href: "/profile", label: t.nav.myDetails },
                  { href: "/faq", label: t.nav.faq },
                  { href: "/data", label: t.nav.dataPage },
                ]}
              />
            </li>
            <li><HideAmountsToggle hideLabel={t.nav.hideAmounts} showLabel={t.nav.showAmounts} /></li>
            {signedIn ? (
              <>
                <li className="hero-bar">
                  <form action={signOut}>
                    <button type="submit" className="link-button">{t.nav.signOut}</button>
                  </form>
                </li>
              </>
            ) : (
              <li className="hero-bar"><Link href="/sign-in">{t.nav.signIn}</Link></li>
            )}
            <li className="hero-bar">
              <form action={setLocale}>
                <input type="hidden" name="locale" value={locale === "en" ? "fr" : "en"} />
                <button type="submit" className="link-button" lang={locale === "en" ? "fr" : "en"}>
                  {t.nav.language}
                </button>
              </form>
            </li>
          </ul>
        </NavToggle>
      </div>
    </header>
  );
}
