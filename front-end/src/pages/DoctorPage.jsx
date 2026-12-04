import { Link } from "react-router-dom";
import { useState } from "react";
import { ArrowRight, MapPin, Clock3, BadgeCheck, ChevronRight, ShieldCheck } from "lucide-react";
import { useDemo } from "../context/demo-context";
import { RatingStars } from "@/components/doctor/doctor-card";
import { NotFound } from "./NotFound";

// Edit the doctor page content and behavior here.
export function DoctorPage({ id }) {
  const { doctors, reviews } = useDemo();
  const d = doctors.find((d) => d.id === id);
  const [tab, setTab] = useState("À propos");
  if (!d) return <NotFound />;
  const drReviews = reviews.filter((r) => r.doctorId === id);
  return (
    <main className="page-bg">
      <div className="container inner-page">
        <div className="breadcrumbs">
          <Link to="/">Accueil</Link>
          <ChevronRight size={14} />
          <Link to="/search">Médecins</Link>
          <ChevronRight size={14} /> Dr {d.prenom} {d.nom}
        </div>
        <div className="profile-layout">
          <div>
            <div className="profile-card">
              <div className="profile-intro">
                <img src={d.photo} alt={`Dr ${d.prenom} ${d.nom}`} />
                <div>
                  <span className="specialty-label">{d.specialite}</span>
                  <h1>
                    Dr {d.prenom} {d.nom}{" "}
                    <BadgeCheck className="verified" size={20} />
                  </h1>
                  <p>
                    <MapPin size={16} /> {d.ville}, Algérie
                  </p>
                  <div className="profile-rating">
                    <RatingStars value={d.note} /> <span>({d.avis} avis)</span>
                    <span className="verified-label">
                      <ShieldCheck size={15} /> Profil vérifié
                    </span>
                  </div>
                </div>
              </div>
              <div className="tabs">
                {["À propos", "Avis", "Localisation"].map((t) => (
                  <button
                    className={tab === t ? "active" : ""}
                    key={t}
                    onClick={() => setTab(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {tab === "À propos" ? (
                <div className="profile-section">
                  <h2>À propos du praticien</h2>
                  <p>{d.biographie}</p>
                  <h3>Informations pratiques</h3>
                  <div className="info-grid">
                    <div>
                      <Clock3 /> Durée de consultation{" "}
                      <b>{d.dureeConsultation} minutes</b>
                    </div>
                    <div>
                      <MapPin /> Adresse du cabinet{" "}
                      <b>
                        {d.adresseCabinet}, {d.ville}
                      </b>
                    </div>
                  </div>
                  <h3>Langues parlées</h3>
                  <p>{d.langues}</p>
                </div>
              ) : tab === "Avis" ? (
                <div className="profile-section">
                  <h2>Avis des patients</h2>
                  {drReviews.length ? (
                    drReviews.map((r) => (
                      <div className="profile-review" key={r.id}>
                        <b>{r.nom}</b>
                        <span className="review-stars">★★★★★</span>
                        <p>{r.commentaire}</p>
                      </div>
                    ))
                  ) : (
                    <p>Aucun avis pour le moment.</p>
                  )}
                </div>
              ) : (
                <div className="profile-section">
                  <h2>Adresse du cabinet</h2>
                  <p>
                    <MapPin size={17} /> {d.adresseCabinet}, {d.ville}, Algérie
                  </p>
                  <div className="map-placeholder">
                    <MapPin size={30} />
                    <b>{d.ville}</b>
                    <span>Adresse du cabinet</span>
                  </div>
                </div>
              )}
            </div>
          </div>
          <aside className="booking-card">
            <span className="eyebrow">PRENEZ RENDEZ-VOUS</span>
            <h2>Consultation au cabinet</h2>
            <div className="booking-price">
              <b>{d.tarifConsultation.toLocaleString("fr-FR")} DA</b>
              <span> / consultation</span>
            </div>
            <p>
              <Clock3 size={17} /> {d.dureeConsultation} minutes
            </p>
            <p>
              <MapPin size={17} /> {d.ville}
            </p>
            <Link
              className="button button-primary full"
              to={`/rdv/nouveau/${d.id}`}
            >
              Prendre rendez-vous <ArrowRight size={17} />
            </Link>
            <small>
              <ShieldCheck size={15} /> Réservation simple et gratuite
            </small>
          </aside>
        </div>
      </div>
    </main>
  );
}
