"use client";

import "./globals.css";

/**
 * Last line of defence: shown only if the site's own frame (header, footer)
 * fails to load, so it brings its own page. Bilingual, plain, with a way back
 * (docs/RESILIENCE.md, row 9).
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en-CA">
      <body>
        <main id="main">
          <div className="wrap">
            <section role="alert">
              <h1>Something went wrong / Un problème est survenu</h1>
              <p>Your saved details are safe. Try again in a moment.</p>
              <p lang="fr-CA">Vos renseignements enregistrés sont en sécurité. Réessayez dans un instant.</p>
              <div className="btn-row">
                <button type="button" className="btn" onClick={() => reset()}>Try again / Réessayer</button>
                {/* A full page load, since the app's own navigation is what failed. */}
                <a className="btn secondary" href="/">Home / Accueil</a>
              </div>
            </section>
          </div>
        </main>
      </body>
    </html>
  );
}
