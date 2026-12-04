import { Mail, Phone } from "lucide-react";
import { NotFound } from "./NotFound";

// Edit the info page content and behavior here.
export function InfoPage({ slug }) {
  const content = {
    "a-propos": [
      "À propos de RDVMed",
      "Nous rapprochons les patients et les professionnels de santé en Algérie grâce à un parcours de rendez-vous simple et accessible.",
    ],
    faq: [
      "Questions fréquentes",
      "Retrouvez les réponses aux questions les plus courantes sur RDVMed.",
    ],
    contact: [
      "Contactez-nous",
      "Une question ? Notre équipe est à votre écoute.",
    ],
    conditions: [
      "Conditions d’utilisation",
      "Cette plateforme est une démonstration. Les fonctionnalités et données présentées sont fictives.",
    ],
    confidentialite: [
      "Confidentialité",
      "Cette démonstration ne conserve pas vos données après rechargement de la page.",
    ],
  }[slug];
  if (!content) return <NotFound />;
  return (
    <main className="page-bg">
      <div className="container inner-page narrow">
        <span className="eyebrow">RDVMED</span>
        <h1>{content[0]}</h1>
        <p>{content[1]}</p>
        {slug === "faq" &&
          [
            [
              "Comment prendre rendez-vous ?",
              "Recherchez votre médecin puis choisissez un créneau.",
            ],
            [
              "Le service est-il gratuit ?",
              "La prise de rendez-vous est gratuite pour les patients.",
            ],
            [
              "Puis-je annuler mon rendez-vous ?",
              "Oui, depuis votre espace patient.",
            ],
          ].map(([q, a]) => (
            <details className="simple-detail" key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        {slug === "contact" && (
          <div className="surface contact-info">
            <p>
              <Mail size={18} /> contact@rdvmed.dz
            </p>
            <p>
              <Phone size={18} /> +213 21 00 00 00
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
