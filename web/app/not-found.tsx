import Link from "next/link";

/**
 * A link to a page that doesn't exist, or to something that was removed
 * (docs/RESILIENCE.md, row 10). Bilingual, like error.tsx, so it reads well
 * whichever language the person was using.
 */
export default function NotFound() {
  return (
    <section>
      <h1>Page not found / Page introuvable</h1>
      <p>This page isn&apos;t here. The link may be old, or what it pointed to was removed. Your saved details are safe.</p>
      <p lang="fr-CA">Cette page n&apos;existe pas. Le lien est peut-être ancien, ou ce qu&apos;il visait a été retiré. Vos renseignements enregistrés sont en sécurité.</p>
      <div className="btn-row">
        <Link className="btn" href="/dashboard">Dashboard / Tableau de bord</Link>
        <Link className="btn secondary" href="/">Home / Accueil</Link>
      </div>
    </section>
  );
}
