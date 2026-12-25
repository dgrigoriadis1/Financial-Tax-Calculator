import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { TabPill } from "@/components/TabPill";
import { ToolFrame } from "@/components/ToolFrame";
import { getDictionary } from "@/lib/i18n/server";
import { getUser } from "@/lib/supabase/server";
import { ProfileProvider } from "@/lib/profile/ProfileProvider";
import { SharedProvider } from "@/lib/household/SharedProvider";
import { HideAmountsProvider } from "@/lib/ui/HideAmounts";
import { ServiceWorker } from "@/components/ServiceWorker";
import { SyncNotice } from "@/components/SyncNotice";
import { LookRoute } from "@/components/LookRoute";
import { StackReturn } from "@/components/StackReturn";
import { BRAND_NAME } from "@/lib/ui/brand";
import { DEFAULT_LOOK, DEFAULT_STYLE, looksCss } from "@/lib/ui/looks";
import { prePaintScript } from "@/lib/ui/prepaint";
import "./globals.css";

// One font everywhere (Dimitri, Dec 21, 2026: "all the words possible have the same font ... this ALSO needs to be
// applied for the numbers", design hand-off step 4): Manrope, the Glass look's font, for titles, text, buttons,
// labels, every figure and what people type. It's a variable font, so every weight from 400 to 800 comes in one file.
// next/font downloads it at build time and serves it from Anna's own domain, so people's browsers never ask
// Google for it. latin-ext keeps every French accent.
const annaFont = Manrope({ subsets: ["latin", "latin-ext"], variable: "--font-manrope", display: "swap" });

// Design system check 14, keyboard-safe: when a phone keyboard opens, the page shrinks to the space
// above it instead of sliding under it, so the field being typed in and the button after it stay in view.
export const viewport: Viewport = { width: "device-width", initialScale: 1, interactiveWidget: "resizes-content" };

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return {
    title: t.meta.title,
    description: t.meta.description,
    robots: { index: false, follow: false },
    appleWebApp: { capable: true, title: BRAND_NAME, statusBarStyle: "default" },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { locale, t } = await getDictionary();
  const { user } = await getUser();
  // The Tools list above the pill, and the pages that get the stacks list beside them on an iPad held sideways.
  const tools = [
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
    { href: "/tools/capital-gains", label: t.nav.capitalGains },
    { href: "/net-worth", label: t.nav.netWorth },
  ];
  return (
    <html lang={locale === "fr" ? "fr-CA" : "en-CA"} className={annaFont.variable} data-look={DEFAULT_LOOK} data-style={DEFAULT_STYLE} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: looksCss() }} />
        {/* Applies the saved look before the page paints, so it doesn't flash the default first. */}
        <script dangerouslySetInnerHTML={{ __html: prePaintScript() }} />
      </head>
      <body>
        <HideAmountsProvider>
        <ProfileProvider signedIn={Boolean(user)} userId={user?.id ?? ""}>
          <SharedProvider signedIn={Boolean(user)}>
          <a className="skip-link" href="#main">{t.nav.skip}</a>
          <SiteHeader t={t} locale={locale} signedIn={Boolean(user)} />
          {/* Phones only: the floating tab bar (design hand-off step 6). It comes right after the top bar, so the
              skip link passes both and the keyboard reaches the tabs before the page. */}
          <TabPill
            labels={t.tabs}
            tools={tools}
          />
          <main id="main" tabIndex={-1}>
            <div className="wrap">
              <SyncNotice t={t} locale={locale} />
              <ToolFrame tools={tools} labels={{ label: t.stacks.label, openNow: t.stacks.openNow, names: t.stacks.names }}>
                {children}
              </ToolFrame>
              <p className="back-to-top"><a href="#main">{t.nav.backToTop}</a></p>
            </div>
          </main>
          <SiteFooter t={t} />
          </SharedProvider>
        </ProfileProvider>
        </HideAmountsProvider>
        <ServiceWorker />
        <LookRoute />
        <StackReturn />
      </body>
    </html>
  );
}
