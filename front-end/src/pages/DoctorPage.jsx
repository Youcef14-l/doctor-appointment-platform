import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  MapPin,
  Clock3,
  BadgeCheck,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { RatingStars } from "@/components/doctor/doctor-card";
import { DoctorAvatar } from "@/components/doctor/doctor-avatar";
import { NotFound } from "./NotFound";
import { doctorsApi } from "../services/doctorsApi";
import { mapDoctorToUi, WEEKDAY_LABELS } from "../utils/mappers";

export function DoctorPage({ id }) {
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [tab, setTab] = useState("À propos");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setNotFound(false);
      try {
        const res = await doctorsApi.getById(id);
        if (!active) return;
        setDoctor(mapDoctorToUi(res.data));
      } catch (err) {
        if (!active) return;
        if (err.status === 404 || err.status === 422) {
          setNotFound(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <main className="page-bg">
        <div className="container inner-page">
          <div className="surface empty-state">
            <p>Chargement du profil du praticien...</p>
          </div>
        </div>
      </main>
    );
  }

  if (notFound || !doctor) return <NotFound />;

  const drReviews = doctor.evaluations || [];

  return (
    <main className="page-bg">
      <div className="container inner-page">
        <div className="breadcrumbs">
          <Link to="/">Accueil</Link>
          <ChevronRight size={14} />
          <Link to="/search">Médecins</Link>
          <ChevronRight size={14} /> Dr {doctor.prenom} {doctor.nom}
        </div>
        <div className="profile-layout">
          <div>
            <div className="profile-card">
              <div className="profile-intro">
                <DoctorAvatar
                  src={doctor.photo}
                  firstName={doctor.prenom}
                  lastName={doctor.nom}
                  alt={`Dr ${doctor.prenom} ${doctor.nom}`}
                />
                <div>
                  <span className="specialty-label">{doctor.specialite}</span>
                  <h1>
                    Dr {doctor.prenom} {doctor.nom}{" "}
                    {doctor.verifiedAt && (
                      <BadgeCheck className="verified" size={20} />
                    )}
                  </h1>
                  <p>
                    <MapPin size={16} /> {doctor.ville}, Algérie
                  </p>
                  <div className="profile-rating">
                    <RatingStars value={doctor.note} />{" "}
                    <span>({doctor.avis} avis)</span>
                    {doctor.verifiedAt && (
                      <span className="verified-label">
                        <ShieldCheck size={15} /> Profil vérifié
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="tabs" role="tablist" aria-label="Informations du praticien">
                {["À propos", "Avis", "Localisation"].map((t) => (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === t}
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
                  <p>{doctor.biographie}</p>
                  <h3>Informations pratiques</h3>
                  <div className="info-grid">
                    <div>
                      <Clock3 /> Durée de consultation{" "}
                      <b>{doctor.dureeConsultation} minutes</b>
                    </div>
                    <div>
                      <MapPin /> Adresse du cabinet{" "}
                      <b>
                        {doctor.adresseCabinet}, {doctor.ville}
                      </b>
                    </div>
                  </div>
                  {doctor.weeklySchedules?.length > 0 && (
                    <>
                      <h3>Horaires d’ouverture</h3>
                      <div className="info-grid">
                        {doctor.weeklySchedules.map((s) => (
                          <div key={s.id}>
                            <Clock3 /> {WEEKDAY_LABELS[s.dayOfWeek] || s.dayOfWeek}{" "}
                            <b>
                              {s.startTime} – {s.endTime}
                            </b>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              ) : tab === "Avis" ? (
                <div className="profile-section">
                  <h2>Avis des patients</h2>
                  {drReviews.length ? (
                    drReviews.map((r) => (
                      <div className="profile-review" key={r.id}>
                        <b>{r.authorName}</b>
                        <span className="review-stars">
                          {"★".repeat(r.rating)}
                        </span>
                        <p>{r.comment || "Consultation évaluée."}</p>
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
                    <MapPin size={17} />{" "}
                    {doctor.cabinet?.name ? `${doctor.cabinet.name} — ` : ""}
                    {doctor.adresseCabinet}, {doctor.ville}, Algérie
                  </p>
                  {doctor.cabinet?.phone && (
                    <p className="muted">Téléphone cabinet : {doctor.cabinet.phone}</p>
                  )}
                  <div className="map-placeholder">
                    <MapPin size={30} />
                    <b>{doctor.ville}</b>
                    <span>{doctor.adresseCabinet}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
          <aside className="booking-card">
            <span className="eyebrow">PRENEZ RENDEZ-VOUS</span>
            <h2>Consultation au cabinet</h2>
            <div className="booking-price">
              <b>{doctor.tarifConsultation.toLocaleString("fr-FR")} DA</b>
              <span> / consultation</span>
            </div>
            <p>
              <Clock3 size={17} /> {doctor.dureeConsultation} minutes
            </p>
            <p>
              <MapPin size={17} /> {doctor.ville}
            </p>
            <Link
              className="button button-primary full"
              to={`/rdv/nouveau/${doctor.id}`}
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
