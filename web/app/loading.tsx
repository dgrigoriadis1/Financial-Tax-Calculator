/** Shown while a page's data loads. Bilingual because it renders before the page knows its words. */
export default function Loading() {
  return (
    <p role="status" aria-live="polite" className="muted loading">
      Loading… / Chargement…
    </p>
  );
}
