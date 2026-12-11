import { Link } from "react-router-dom";
import { MapPin, Star, ArrowUpRight, Heart, BadgeCheck } from "lucide-react";
import { useApp } from "@/src/context/app-context";
import { DoctorAvatar } from "@/components/doctor/doctor-avatar";

export function RatingStars({ value = 0 }) {
  const num = Number(value);
  return (
    <span className="stars" aria-label={`${num} sur 5`}>
      <Star size={15} fill="currentColor" />{" "}
      <b>{num > 0 ? num.toFixed(1) : "Nouveau"}</b>
    </span>
  );
}

export function DoctorCard({ doctor, compact = false }) {
  const { favorites, toggleFavorite } = useApp();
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
          <DoctorAvatar
            src={doctor.photo}
            firstName={doctor.prenom}
            lastName={doctor.nom}
            alt={fullName}
          />
        </Link>
        <button
          type="button"
          className={`favorite ${favorite ? "selected" : ""}`}
          aria-label={favorite ? "Retirer des favoris" : "Ajouter aux favoris"}
          aria-pressed={favorite}
          onClick={() => toggleFavorite(doctor.id)}
        >
          <Heart size={18} fill={favorite ? "currentColor" : "none"} />
        </button>
        {(doctor.weeklySchedules?.length || 0) > 0 && (
          <span className="available">
            <span /> Disponible
          </span>
        )}
      </div>
      <div className="doctor-info">
        <div className="doctor-top">
          <span className="specialty-label">{doctor.specialite}</span>
          <RatingStars value={doctor.note} />
        </div>
        <h3>
          <Link to={profile}>{fullName}</Link>
          {doctor.verifiedAt && (
            <BadgeCheck size={16} className="verified" aria-label="Vérifié" />
          )}
        </h3>
        <p>
          <MapPin size={15} /> {doctor.ville}, Algérie
        </p>
        <div className="doctor-bottom">
          <span>
            <b>{Number(doctor.tarifConsultation || 0).toLocaleString("fr-FR")} DA</b>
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
