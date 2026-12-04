import { ArrowRight } from "lucide-react";
import { useDemo } from "../context/demo-context";

// Edit the pricing page content and behavior here.
export function PricingPage() {
  const { plans, notify } = useDemo();
  return (
    <main>
      <div className="container inner-page">
        <div className="page-title centered">
          <span className="eyebrow">POUR LES PROFESSIONNELS DE SANTÉ</span>
          <h1>Des offres adaptées à votre activité</h1>
          <p>Choisissez la formule qui vous accompagne au quotidien.</p>
        </div>
        <div className="pricing-grid">
          {plans
            .filter((p) => p.actif)
            .map((p, i) => (
              <article
                className={`surface price-card ${i === 1 ? "featured" : ""}`}
                key={p.id}
              >
                {i === 1 && (
                  <span className="price-badge">LE PLUS POPULAIRE</span>
                )}
                <h2>{p.nom}</h2>
                <p>Pour développer votre activité en toute simplicité.</p>
                <div className="price">
                  <b>{p.prix.toLocaleString("fr-FR")}</b> DA{" "}
                  <span>/ {p.dureeMois === 12 ? "an" : "mois"}</span>
                </div>
                <ul>
                  <li>Profil professionnel vérifié</li>
                  <li>Prise de rendez-vous en ligne</li>
                  <li>Jusqu’à {p.nbMaxRendezVous} rendez-vous</li>
                  <li>Gestion de votre planning</li>
                </ul>
                <button
                  className={`button ${i === 1 ? "button-primary" : "button-outline"} full`}
                  onClick={() =>
                    notify("Sélection de formule disponible en démonstration")
                  }
                >
                  Choisir cette formule <ArrowRight size={16} />
                </button>
              </article>
            ))}
        </div>
        <p className="centered muted">
          Paiements et abonnements simulés : aucun débit réel.
        </p>
      </div>
    </main>
  );
}
