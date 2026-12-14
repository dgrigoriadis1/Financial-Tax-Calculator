import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1>Page not found / Page introuvable</h1>
      <p><Link href="/">Home / Accueil</Link></p>
    </>
  );
}
