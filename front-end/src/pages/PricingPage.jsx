import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/app-context";

export function PricingPage() {
  const { plans, user, notify } = useApp();
  const navigate = useNavigate();

  const handleChoose = (plan) => {
    if (!user) {
      notify("Connectez-vous ou inscrivez-vous en tant que médecin pour souscrire.");
      navigate("/register/medecin");
      return;
    }
    if (user.role !== "DOCTOR") {
      notify("Les abonnements sont réservés aux médecins.", "error");
      return;
    }
    navigate(`/medecin-espace/abonnement?planId=${plan.id}`);
  };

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
            .filter((p) => p.isActive)
            .map((p, i) => (
              <article
                className={`surface price-card ${i === 1 ? "featured" : ""}`}
                key={p.id}
              >
                {i === 1 && (
                  <span className="price-badge">LE PLUS POPULAIRE</span>
                )}
                <h2>{p.name}</h2>
                <p>Pour développer votre activité en toute simplicité.</p>
                <div className="price">
                  <b>{Number(p.price).toLocaleString("fr-FR")}</b> {p.currency}{" "}
                  <span>/ {p.durationMonths === 12 ? "an" : `${p.durationMonths} mois`}</span>
                </div>
                <ul>
                  <li>Profil professionnel vérifié</li>
                  <li>Prise de rendez-vous en ligne</li>
                  <li>
                    {p.maxAppointments
                      ? `Jusqu’à ${p.maxAppointments} rendez-vous`
                      : "Rendez-vous illimités"}
                  </li>
                  <li>Gestion de votre planning</li>
                </ul>
                <button
                  type="button"
                  className={`button ${i === 1 ? "button-primary" : "button-outline"} full`}
                  onClick={() => handleChoose(p)}
                >
                  Choisir cette formule <ArrowRight size={16} />
                </button>
              </article>
            ))}
        </div>
        <p className="centered muted">
          En mode développement, les paiements en ligne utilisent l’adaptateur de test simulé.
        </p>
      </div>
    </main>
  );
}
