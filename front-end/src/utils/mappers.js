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
 * Never substitutes random external images for missing profile photos; `photo` is null
 * when the doctor has not uploaded a real profile image.
 */
export function mapDoctorToUi(doc) {
  if (!doc) return null;
  return {
    ...doc,
    prenom: doc.firstName,
    nom: doc.lastName,
    photo: doc.profileImageUrl || null,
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
