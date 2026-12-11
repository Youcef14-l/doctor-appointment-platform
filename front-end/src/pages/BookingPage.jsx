import { Link } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  CalendarDays,
  CheckCircle2,
  Clock3,
} from "lucide-react";
import { useApp } from "../context/app-context";
import { NotFound } from "./NotFound";
import { doctorsApi } from "../services/doctorsApi";
import { appointmentsApi } from "../services/appointmentsApi";
import { mapDoctorToUi } from "../utils/mappers";
import { DoctorAvatar } from "../../components/doctor/doctor-avatar";

const today = () => new Date().toISOString().slice(0, 10);

export function BookingPage({ id }) {
  const { user, notify } = useApp();
  const [doctor, setDoctor] = useState(null);
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [step, setStep] = useState(1);
  const [date, setDate] = useState(today());
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slot, setSlot] = useState("");
  const [motif, setMotif] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadDoctor() {
      setLoadingDoctor(true);
      try {
        const res = await doctorsApi.getById(id);
        if (!active) return;
        setDoctor(mapDoctorToUi(res.data));
      } catch {
        if (active) setNotFound(true);
      } finally {
        if (active) setLoadingDoctor(false);
      }
    }
    loadDoctor();
    return () => {
      active = false;
    };
  }, [id]);

  const fetchSlots = useCallback(async () => {
    if (!id || !date) return;
    setLoadingSlots(true);
    try {
      const res = await doctorsApi.getAvailableSlots(id, date);
      setSlots(res.data?.slots || []);
    } catch (err) {
      setSlots([]);
      notify(err.message || "Impossible de charger les créneaux.", "error");
    } finally {
      setLoadingSlots(false);
    }
  }, [id, date, notify]);

  useEffect(() => {
    if (doctor) {
      fetchSlots();
    }
  }, [doctor, fetchSlots]);

  if (loadingDoctor) {
    return (
      <main className="page-bg">
        <div className="container booking-wrap">
          <div className="surface empty-state">
            <p>Chargement...</p>
          </div>
        </div>
      </main>
    );
  }

  if (notFound || !doctor) return <NotFound />;

  const handleConfirm = async () => {
    if (!user || user.role !== "PATIENT" || submitting) return;
    setSubmitting(true);
    try {
      const res = await appointmentsApi.create({
        doctorId: id,
        date,
        startTime: slot,
        reason: motif.trim() || undefined,
      });
      setConfirmed(res.data);
      setStep(3);
      notify("Rendez-vous enregistré !");
    } catch (err) {
      notify(err.message || "Ce créneau n’est plus disponible.", "error");
      setSlot("");
      setStep(1);
      fetchSlots();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page-bg">
      <div className="container booking-wrap">
        <Link className="back-link" to={`/medecin/${id}`}>
          <ArrowLeft size={16} /> Retour au profil
        </Link>
        <div className="page-title">
          <span className="eyebrow">VOTRE RENDEZ-VOUS</span>
          <h1>Réserver une consultation</h1>
          <p>Quelques étapes pour prendre soin de vous.</p>
        </div>
        <div className="booking-steps">
          {["Date et heure", "Informations", "Confirmation"].map((s, i) => (
            <div className={step >= i + 1 ? "active" : ""} key={s}>
              <span>{step > i + 1 ? "✓" : i + 1}</span>
              {s}
            </div>
          ))}
        </div>
        <div className="booking-layout">
          <div className="surface booking-content">
            {step === 1 ? (
              <>
                <h2>Choisissez votre créneau</h2>
                <p>Sélectionnez une date et un horaire qui vous conviennent.</p>
                <label className="field">
                  Date de consultation
                  <input
                    type="date"
                    min={today()}
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setSlot("");
                    }}
                  />
                </label>
                <h3>Horaires disponibles</h3>
                {loadingSlots ? (
                  <p className="muted">Chargement des créneaux...</p>
                ) : slots.length === 0 ? (
                  <p>
                    Aucun horaire disponible pour cette date. Veuillez choisir
                    une autre journée.
                  </p>
                ) : (
                  <div className="slot-grid">
                    {slots.map((s) => (
                      <button
                        type="button"
                        disabled={!s.available}
                        className={slot === s.startTime ? "selected" : ""}
                        onClick={() => setSlot(s.startTime)}
                        key={s.startTime}
                      >
                        {s.startTime}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  disabled={!slot || date < today()}
                  onClick={() => setStep(2)}
                  className="button button-primary full"
                >
                  Continuer <ArrowRight size={16} />
                </button>
              </>
            ) : step === 2 ? (
              <>
                <h2>Quelques informations</h2>
                <p>Précisez le motif de votre consultation.</p>
                <label className="field">
                  Motif de consultation
                  <textarea
                    value={motif}
                    onChange={(e) => setMotif(e.target.value)}
                    placeholder="Décrivez brièvement le motif de votre visite"
                    rows={4}
                  />
                </label>
                {!user ? (
                  <div className="notice">
                    Connectez-vous avec un compte patient pour confirmer votre
                    rendez-vous.{" "}
                    <Link to={`/login?redirect=/rdv/nouveau/${id}`}>
                      Se connecter
                    </Link>{" "}
                    ou <Link to="/register">créer un compte patient</Link>.
                  </div>
                ) : user.role !== "PATIENT" ? (
                  <div className="notice">
                    Seuls les comptes patients peuvent réserver une consultation.
                  </div>
                ) : null}
                <div className="button-row">
                  <button
                    type="button"
                    className="button button-outline"
                    onClick={() => setStep(1)}
                  >
                    Retour
                  </button>
                  <button
                    type="button"
                    disabled={!user || user.role !== "PATIENT" || submitting}
                    className="button button-primary"
                    onClick={handleConfirm}
                  >
                    {submitting
                      ? "Enregistrement..."
                      : "Confirmer le rendez-vous"}
                  </button>
                </div>
              </>
            ) : (
              <div className="confirmation">
                <CheckCircle2 size={52} />
                <h2>Votre demande de rendez-vous est enregistrée !</h2>
                <p>
                  Votre rendez-vous pour le {confirmed?.date} à{" "}
                  {confirmed?.startTime} est en attente de confirmation par le
                  praticien.
                </p>
                <Link
                  className="button button-primary"
                  to="/compte/rendez-vous"
                >
                  Voir mes rendez-vous
                </Link>
              </div>
            )}
          </div>
          <aside className="surface booking-summary">
            <h3>Votre praticien</h3>
            <div className="summary-doctor">
              <DoctorAvatar
                src={doctor.photo}
                firstName={doctor.prenom}
                lastName={doctor.nom}
                decorative
              />
              <div>
                <b>
                  Dr {doctor.prenom} {doctor.nom}
                </b>
                <span>{doctor.specialite}</span>
              </div>
            </div>
            <div className="summary-line">
              <MapPin size={16} /> {doctor.adresseCabinet}, {doctor.ville}
            </div>
            <div className="summary-line">
              <Clock3 size={16} /> {doctor.dureeConsultation} minutes
            </div>
            {slot && (
              <div className="summary-line">
                <CalendarDays size={16} /> {date} à {slot}
              </div>
            )}
            <div className="summary-total">
              <span>Consultation</span>
              <b>{doctor.tarifConsultation.toLocaleString("fr-FR")} DA</b>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
