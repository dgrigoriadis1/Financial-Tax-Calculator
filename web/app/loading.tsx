/** Shown while a page's data loads: grey placeholders in the shape of a page. Bilingual because it renders before the page knows its words. */
export default function Loading() {
  return (
    <div className="wrap" aria-busy="true">
      <p role="status" aria-live="polite" className="visually-hidden">
        Loading… / Chargement…
      </p>
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-line short" />
      <div className="skeleton skeleton-card" />
    </div>
  );
}
