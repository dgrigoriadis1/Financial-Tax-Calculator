import Link from "next/link";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { PEXELS_LICENCE } from "@/lib/opening/footage";
import { RichText } from "./RichText";

/** The one and only site footer, rendered once from app/layout.tsx. */
export function SiteFooter({ t }: { t: Dictionary }) {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p><RichText text={t.footer.tagline} /></p>
        <p className="nfa"><RichText text={t.footer.nfa} /></p>
        <ul className="footer-links"><li><Link href="/faq">{t.faq.link}</Link></li><li><Link href="/data"><RichText text={t.data.link} /></Link></li><li><Link href="/feedback">{t.feedback.link}</Link></li></ul>
        {/* The opening's background clips are from Pexels (docs/CREDITS.md); their licence page, checked Dec 22, 2026. */}
        <p className="footage-credit">
          {t.footer.footage} <a href={PEXELS_LICENCE} rel="noopener noreferrer">{t.footer.footageLink}</a>. <RichText text={t.footer.footageNote} />
        </p>
        <p className="muted">{t.footer.rights}</p>
      </div>
    </footer>
  );
}
