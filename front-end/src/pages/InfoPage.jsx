import { Mail, Phone } from "lucide-react";
import { NotFound } from "./NotFound";

// Edit the info page content and behavior here.
export function InfoPage({ slug }) {
  const content = {
    "a-propos": [
      "À propos de MaSanté",
      "MaSanté rapproche les patients et les professionnels de santé en Algérie grâce à un parcours de prise de rendez-vous médical simple, sécurisé et accessible.",
    ],
    faq: [
      "Questions fréquentes",
      "Retrouvez les réponses aux questions les plus courantes sur l’utilisation de MaSanté.",
    ],
    contact: [
      "Contactez-nous",
      "Une question sur votre compte ou un rendez-vous ? Notre équipe est à votre écoute.",
    ],
    conditions: [
      "Conditions d’utilisation",
      "L’utilisation de la plateforme MaSanté implique le respect des règles de prise de rendez-vous, de ponctualité et de confidentialité des échanges médicaux.",
    ],
    confidentialite: [
      "Confidentialité et protection des données",
      "Vos données personnelles et votre historique de rendez-vous sont stockés de manière sécurisée et accessibles uniquement aux personnes autorisées selon votre rôle.",
    ],
  }[slug];
  if (!content) return <NotFound />;
  return (
    <main className="page-bg">
      <div className="container inner-page narrow">
        <span className="eyebrow">MASANTÉ</span>
        <h1>{content[0]}</h1>
        <p>{content[1]}</p>
        {slug === "faq" &&
          [
            [
              "Comment prendre rendez-vous ?",
              "Recherchez votre médecin par spécialité ou ville, consultez ses créneaux disponibles et confirmez votre demande en ligne.",
            ],
            [
              "Le service est-il gratuit pour les patients ?",
              "Oui, la recherche de praticiens et la prise de rendez-vous en ligne sont entièrement gratuites pour les patients.",
            ],
            [
              "Puis-je modifier ou annuler mon rendez-vous ?",
              "Oui, depuis votre espace patient dans l’onglet Rendez-vous, selon le statut du rendez-vous.",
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
              <Mail size={18} /> contact@masante.dz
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
