"use client";

import Link from "next/link";

/** Shown when a page fails. Nothing the person typed is lost from their saved details. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section role="alert">
      <h1>Something went wrong / Un problème est survenu</h1>
      <p>Your saved details are safe. Try again, or go back to the home page. If it keeps happening, tell us what you were doing.</p>
      <p lang="fr-CA">Vos renseignements enregistrés sont en sécurité. Réessayez, ou retournez à l&apos;accueil. Si le problème revient, dites-nous ce que vous faisiez.</p>
      <div className="btn-row">
        <button type="button" className="btn" onClick={() => reset()}>Try again / Réessayer</button>
        <Link className="btn secondary" href="/">Home / Accueil</Link>
        <Link className="btn secondary" href="/feedback">Tell us / Dites-le-nous</Link>
      </div>
    </section>
  );
}
