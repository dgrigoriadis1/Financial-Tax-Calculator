import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getDictionary } from "@/lib/i18n/server";
import { getUser } from "@/lib/supabase/server";
import { ProfileProvider } from "@/lib/profile/ProfileProvider";
import { SharedProvider } from "@/lib/household/SharedProvider";
import { HideAmountsProvider } from "@/lib/ui/HideAmounts";
import { ServiceWorker } from "@/components/ServiceWorker";
import { CUSTOM_LOOK, CUSTOM_STORAGE_KEY, SAFE_VARS } from "@/lib/ui/colourwheel";
import { DEFAULT_LOOK, LOOK_IDS, LOOK_STORAGE_KEY, looksCss } from "@/lib/ui/looks";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return {
    title: t.meta.title,
    description: t.meta.description,
    robots: { index: false, follow: false },
    appleWebApp: { capable: true, title: "Anna", statusBarStyle: "default" },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { locale, t } = await getDictionary();
  const { user } = await getUser();
  return (
    <html lang={locale === "fr" ? "fr-CA" : "en-CA"} data-look={DEFAULT_LOOK} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: looksCss() }} />
        {/* Applies the saved look before the page paints, so it doesn't flash the default first. */}
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var v=localStorage.getItem(${JSON.stringify(LOOK_STORAGE_KEY)});var h=document.documentElement;if(${JSON.stringify(LOOK_IDS)}.indexOf(v)>-1)h.setAttribute("data-look",v);else if(v==="${CUSTOM_LOOK}"){var c=JSON.parse(localStorage.getItem(${JSON.stringify(CUSTOM_STORAGE_KEY)})||"null");if(c&&typeof c.vars==="string"&&new RegExp(${JSON.stringify(SAFE_VARS.source)}).test(c.vars)){h.setAttribute("data-look",v);h.setAttribute("style",c.vars)}}}catch(e){}})();` }} />
      </head>
      <body>
        <HideAmountsProvider>
        <ProfileProvider signedIn={Boolean(user)}>
          <SharedProvider signedIn={Boolean(user)}>
          <a className="skip-link" href="#main">{t.nav.skip}</a>
          <SiteHeader t={t} locale={locale} signedIn={Boolean(user)} />
          <main id="main" tabIndex={-1}>
            <div className="wrap">
              {children}
              <p className="back-to-top"><a href="#main">{t.nav.backToTop}</a></p>
            </div>
          </main>
          <SiteFooter t={t} />
          </SharedProvider>
        </ProfileProvider>
        </HideAmountsProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
