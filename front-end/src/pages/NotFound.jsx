import { Link } from "react-router-dom";

// Edit the notfound page content and behavior here.
export function NotFound() {
  return (
    <main className="container inner-page centered">
      <span className="eyebrow">PAGE INTROUVABLE</span>
      <h1>Cette page n’existe pas.</h1>
      <p>Retrouvez votre chemin vers l’accueil.</p>
      <Link className="button button-primary" to="/">
        Retour à l’accueil
      </Link>
    </main>
  );
}
