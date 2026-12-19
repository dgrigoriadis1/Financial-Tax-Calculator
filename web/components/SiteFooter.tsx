import Link from "next/link";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { RichText } from "./RichText";

/** The one and only site footer, rendered once from app/layout.tsx. */
export function SiteFooter({ t }: { t: Dictionary }) {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p><RichText text={t.footer.tagline} /></p>
        <p className="nfa"><RichText text={t.footer.nfa} /></p>
        <p><Link href="/faq">{t.faq.link}</Link> · <Link href="/data"><RichText text={t.data.link} /></Link> · <Link href="/feedback">{t.feedback.link}</Link></p>
        <p className="muted">{t.footer.rights}</p>
      </div>
    </footer>
  );
}
