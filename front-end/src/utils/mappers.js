const FALLBACK_PHOTOS = [
  "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80",
];

function deterministicPhoto(id = "") {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_PHOTOS[hash % FALLBACK_PHOTOS.length];
}

export const STATUS_LABELS = {
  PLANNED: "Planifié",
  CONFIRMED: "Confirmé",
  COMPLETED: "Terminé",
  CANCELLED: "Annulé",
  ABSENT: "Absent",
  ACTIVE: "Actif",
  PENDING: "En attente",
  SUSPENDED: "Suspendu",
  REJECTED: "Refusé",
  EXPIRED: "Expiré",
  SUCCEEDED: "Réussi",
  FAILED: "Échoué",
  REFUNDED: "Remboursé",
};

/**
 * Maps canonical backend enum values to the existing CSS status class suffixes
 * in `styles/pages.css` without altering the visual design tokens.
 */
export const STATUS_CSS_CLASS = {
  PLANNED: "PLANIFIE",
  CONFIRMED: "CONFIRME",
  COMPLETED: "TERMINE",
  CANCELLED: "ANNULE",
  ABSENT: "ABSENT",
  ACTIVE: "ACTIF",
  PENDING: "EN_ATTENTE",
  SUSPENDED: "SUSPENDU",
  REJECTED: "ANNULE",
  EXPIRED: "TERMINE",
  SUCCEEDED: "ACTIF",
  FAILED: "ANNULE",
  REFUNDED: "TERMINE",
};

export const WEEKDAY_LABELS = {
  SUNDAY: "Dimanche",
  MONDAY: "Lundi",
  TUESDAY: "Mardi",
  WEDNESDAY: "Mercredi",
  THURSDAY: "Jeudi",
  FRIDAY: "Vendredi",
  SATURDAY: "Samedi",
};

export const ORDERED_WEEKDAYS = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

/**
 * Adapts a backend doctor API object into the shape expected by existing UI components
 * while preserving raw backend fields.
 */
export function mapDoctorToUi(doc) {
  if (!doc) return null;
  return {
    ...doc,
    prenom: doc.firstName,
    nom: doc.lastName,
    photo: deterministicPhoto(doc.id),
    specialite: doc.specialty?.name || "Médecin",
    numeroLicence: doc.licenseNumber,
    biographie:
      doc.biography ||
      "Praticien à l’écoute de ses patients sur MaSanté.",
    adresseCabinet: doc.cabinet?.address || "Cabinet non renseigné",
    ville: doc.cabinet?.city || "Algérie",
    tarifConsultation: Number(doc.consultationFee ?? 0),
    dureeConsultation: doc.consultationDuration ?? 30,
    note: Number(doc.averageRating || 0),
    avis: doc.reviewCount || 0,
    statutCompte: doc.status,
  };
}
