import { Link } from "react-router-dom";
import { MapPin, Star, ArrowUpRight, Heart, BadgeCheck } from "lucide-react";
import { useDemo } from "@/src/context/demo-context";

export function RatingStars({ value = 5 }) {
  return (
    <span className="stars" aria-label={`${value} sur 5`}>
      <Star size={15} fill="currentColor" /> <b>{Number(value).toFixed(1)}</b>
    </span>
  );
}

export function DoctorCard({ doctor, compact = false }) {
  const { favorites, setFavorites, notify } = useDemo();
  const favorite = favorites.includes(doctor.id);
  const profile = `/medecin/${doctor.id}`;
  const fullName = `Dr ${doctor.prenom} ${doctor.nom}`;

  return (
    <article className={`doctor-card ${compact ? "compact" : ""}`}>
      <div className="doctor-photo">
        <Link
          to={profile}
          className="doctor-photo-link"
          tabIndex={-1}
          aria-hidden="true"
        >
          <img src={doctor.photo} alt={fullName} loading="lazy" />
        </Link>
        <button
          type="button"
          className={`favorite ${favorite ? "selected" : ""}`}
          aria-label={favorite ? "Retirer des favoris" : "Ajouter aux favoris"}
          aria-pressed={favorite}
          onClick={() => {
            setFavorites(
              favorite
                ? favorites.filter((id) => id !== doctor.id)
                : [...favorites, doctor.id],
            );
            notify(favorite ? "Retiré des favoris" : "Ajouté aux favoris");
          }}
        >
          <Heart size={18} fill={favorite ? "currentColor" : "none"} />
        </button>
        <span className="available">
          <span /> Disponible
        </span>
      </div>
      <div className="doctor-info">
        <div className="doctor-top">
          <span className="specialty-label">{doctor.specialite}</span>
          <RatingStars value={doctor.note} />
        </div>
        <h3>
          <Link to={profile}>{fullName}</Link>
          <BadgeCheck size={16} className="verified" aria-label="Vérifié" />
        </h3>
        <p>
          <MapPin size={15} /> {doctor.ville}, Algérie
        </p>
        <div className="doctor-bottom">
          <span>
            <b>{doctor.tarifConsultation.toLocaleString("fr-FR")} DA</b>
            <small> / consultation</small>
          </span>
          <Link to={profile} aria-label={`Voir le profil du ${fullName}`}>
            <ArrowUpRight size={19} />
          </Link>
        </div>
      </div>
    </article>
  );
}