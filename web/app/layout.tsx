import type { Metadata, Viewport } from "next";
import { Inter_Tight, JetBrains_Mono, Unbounded } from "next/font/google";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getDictionary } from "@/lib/i18n/server";
import { getUser } from "@/lib/supabase/server";
import { ProfileProvider } from "@/lib/profile/ProfileProvider";
import { SharedProvider } from "@/lib/household/SharedProvider";
import { HideAmountsProvider } from "@/lib/ui/HideAmounts";
import { ServiceWorker } from "@/components/ServiceWorker";
import { SyncNotice } from "@/components/SyncNotice";
import { LookRoute } from "@/components/LookRoute";
import { BRAND_NAME } from "@/lib/ui/brand";
import { DEFAULT_LOOK, DEFAULT_STYLE, looksCss } from "@/lib/ui/looks";
import { prePaintScript } from "@/lib/ui/prepaint";
import "./globals.css";

// The look's three fonts (design hand-off, Dec 21, 2026): Unbounded for headings, Inter Tight for text,
// JetBrains Mono for numbers. next/font downloads them at build time and serves them from Anna's own
// domain, so people's browsers never ask Google for them. latin-ext keeps every French accent.
const headFont = Unbounded({ subsets: ["latin", "latin-ext"], variable: "--font-unbounded", display: "swap" });
const bodyFont = Inter_Tight({ subsets: ["latin", "latin-ext"], variable: "--font-inter-tight", display: "swap" });
const numFont = JetBrains_Mono({ subsets: ["latin", "latin-ext"], variable: "--font-jetbrains-mono", display: "swap" });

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
  return (
    <html lang={locale === "fr" ? "fr-CA" : "en-CA"} className={`${headFont.variable} ${bodyFont.variable} ${numFont.variable}`} data-look={DEFAULT_LOOK} data-style={DEFAULT_STYLE} suppressHydrationWarning>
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
          <main id="main" tabIndex={-1}>
            <div className="wrap">
              <SyncNotice t={t} />
              {children}
              <p className="back-to-top"><a href="#main">{t.nav.backToTop}</a></p>
            </div>
          </main>
          <SiteFooter t={t} />
          </SharedProvider>
        </ProfileProvider>
        </HideAmountsProvider>
        <ServiceWorker />
        <LookRoute />
      </body>
    </html>
  );
}
