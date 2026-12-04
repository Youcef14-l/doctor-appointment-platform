import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { ArrowLeft, ArrowRight, MapPin, CalendarDays, CheckCircle2, Clock3 } from "lucide-react";
import { useDemo } from "../context/demo-context";
import { NotFound } from "./NotFound";

// Edit the booking page content and behavior here.
const today = () => new Date().toISOString().slice(0, 10);
export function BookingPage({ id }) {
  const { doctors, appointments, setAppointments, role, notify } = useDemo();
  const navigate = useNavigate();
  const d = doctors.find((x) => x.id === id);
  const [step, setStep] = useState(1);
  const [date, setDate] = useState(today());
  const [slot, setSlot] = useState("");
  const [motif, setMotif] = useState("");
  const [confirmed, setConfirmed] = useState(null);
  if (!d) return <NotFound />;
  const slots = [
    "08:00",
    "08:30",
    "09:00",
    "09:30",
    "10:00",
    "10:30",
    "11:00",
    "13:00",
    "13:30",
    "14:00",
    "14:30",
    "15:00",
  ];
  const taken = appointments
    .filter(
      (a) =>
        a.doctorId === id &&
        a.date === date &&
        !["ANNULE", "ABSENT"].includes(a.statut),
    )
    .map((a) => a.heureDebut);
  const weekday = new Date(`${date}T12:00:00`).getDay();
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
                {weekday === 0 ? (
                  <p>
                    Le cabinet est fermé le dimanche. Veuillez choisir une autre
                    date.
                  </p>
                ) : (
                  <div className="slot-grid">
                    {slots.map((t) => (
                      <button
                        disabled={taken.includes(t)}
                        className={slot === t ? "selected" : ""}
                        onClick={() => setSlot(t)}
                        key={t}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
                <button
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
                {!role && (
                  <div className="notice">
                    Mode démonstration : la réservation sera associée à un
                    patient fictif. Vous pouvez aussi{" "}
                    <Link to="/login">choisir un espace de démonstration</Link>.
                  </div>
                )}
                <div className="button-row">
                  <button
                    className="button button-outline"
                    onClick={() => setStep(1)}
                  >
                    Retour
                  </button>
                  <button
                    className="button button-primary"
                    onClick={() => {
                      if (taken.includes(slot)) {
                        notify("Ce créneau n’est plus disponible.");
                        setStep(1);
                        return;
                      }
                      const a = {
                        id: String(Date.now()),
                        doctorId: id,
                        patientId: "1",
                        date,
                        heureDebut: slot,
                        statut: "CONFIRME",
                        motif: motif || "Consultation",
                      };
                      setAppointments([a, ...appointments]);
                      setConfirmed(a);
                      setStep(3);
                    }}
                  >
                    Confirmer le rendez-vous
                  </button>
                </div>
              </>
            ) : (
              <div className="confirmation">
                <CheckCircle2 size={52} />
                <h2>Votre rendez-vous est confirmé !</h2>
                <p>
                  Votre réservation de démonstration a bien été enregistrée pour
                  le {confirmed?.date} à {confirmed?.heureDebut}.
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
              <img src={d.photo} alt="" />
              <div>
                <b>
                  Dr {d.prenom} {d.nom}
                </b>
                <span>{d.specialite}</span>
              </div>
            </div>
            <div className="summary-line">
              <MapPin size={16} /> {d.adresseCabinet}, {d.ville}
            </div>
            <div className="summary-line">
              <Clock3 size={16} /> {d.dureeConsultation} minutes
            </div>
            {slot && (
              <div className="summary-line">
                <CalendarDays size={16} /> {date} à {slot}
              </div>
            )}
            <div className="summary-total">
              <span>Consultation</span>
              <b>{d.tarifConsultation} DA</b>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
