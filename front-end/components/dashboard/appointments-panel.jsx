import { useCallback, useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import { useApp } from "@/src/context/app-context";
import { appointmentsApi } from "@/src/services/appointmentsApi";
import { doctorsApi } from "@/src/services/doctorsApi";
import { STATUS_CSS_CLASS, STATUS_LABELS } from "@/src/utils/mappers";
import { DoctorAvatar } from "@/components/doctor/doctor-avatar";

export function StatusBadge({ value }) {
  const cssSuffix = STATUS_CSS_CLASS[value] || value;
  return (
    <span className={`status status-${cssSuffix}`}>
      {STATUS_LABELS[value] || value}
    </span>
  );
}

export function AppointmentsPanel({ section, limitPreview = null, onChanged }) {
  const { notify } = useApp();
  const isPatient = section === "compte";
  const isDoctor = section === "medecin-espace";

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [view, setView] = useState("all");
  const [anchorDate, setAnchorDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const [reviewTarget, setReviewTarget] = useState(null);
  const [consultTarget, setConsultTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleSlots, setRescheduleSlots] = useState([]);
  const [rescheduleSlot, setRescheduleSlot] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await appointmentsApi.listMe({
        status: filter === "ALL" ? undefined : filter,
        view: isDoctor && view !== "all" ? view : undefined,
        date: isDoctor && view !== "all" ? anchorDate : undefined,
        q: query.trim() || undefined,
        page,
        limit: limitPreview || 10,
      });
      setItems(res.data || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: (res.data || []).length });
    } catch (err) {
      notify(err.message || "Erreur lors du chargement des rendez-vous", "error");
    } finally {
      setLoading(false);
    }
  }, [filter, view, anchorDate, query, page, limitPreview, isDoctor, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = async (appt, nextStatus, reasonArg) => {
    if (busyId) return;
    if (nextStatus === "CANCELLED" && reasonArg === undefined) {
      setCancelTarget(appt);
      setCancelReason("");
      return;
    }
    setBusyId(appt.id);
    try {
      await appointmentsApi.updateStatus(appt.id, {
        status: nextStatus,
        cancellationReason: reasonArg || undefined,
      });
      notify("Statut du rendez-vous mis à jour");
      await load();
      onChanged?.();
    } catch (err) {
      notify(err.message || "Impossible de mettre à jour le statut", "error");
    } finally {
      setBusyId(null);
    }
  };

  const submitCancellation = async (e) => {
    e.preventDefault();
    if (!cancelTarget || busyId) return;
    const target = cancelTarget;
    const reason = cancelReason.trim();
    setCancelTarget(null);
    setCancelReason("");
    await handleStatusChange(target, "CANCELLED", reason);
  };

  const openReschedule = async (appt) => {
    setRescheduleTarget(appt);
    const d = appt.date;
    setRescheduleDate(d);
    setRescheduleSlot("");
    try {
      const res = await doctorsApi.getAvailableSlots(appt.doctorId, d);
      setRescheduleSlots(res.data?.slots || []);
    } catch {
      setRescheduleSlots([]);
    }
  };

  const handleRescheduleDateChange = async (nextDate) => {
    setRescheduleDate(nextDate);
    setRescheduleSlot("");
    if (!rescheduleTarget) return;
    try {
      const res = await doctorsApi.getAvailableSlots(rescheduleTarget.doctorId, nextDate);
      setRescheduleSlots(res.data?.slots || []);
    } catch {
      setRescheduleSlots([]);
    }
  };

  const submitReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget || !rescheduleSlot || busyId) return;
    setBusyId(rescheduleTarget.id);
    try {
      await appointmentsApi.reschedule(rescheduleTarget.id, {
        date: rescheduleDate,
        startTime: rescheduleSlot,
      });
      notify("Rendez-vous replanifié");
      setRescheduleTarget(null);
      await load();
      onChanged?.();
    } catch (err) {
      notify(err.message || "Impossible de replanifier ce créneau", "error");
    } finally {
      setBusyId(null);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget || busyId) return;
    const f = new FormData(e.currentTarget);
    setBusyId(reviewTarget.id);
    try {
      await appointmentsApi.submitEvaluation({
        appointmentId: reviewTarget.id,
        rating: Number(f.get("note")),
        comment: String(f.get("commentaire") || "").trim() || undefined,
      });
      notify("Votre avis a été enregistré");
      setReviewTarget(null);
      await load();
      onChanged?.();
    } catch (err) {
      notify(err.message || "Erreur lors de l’envoi de l’avis", "error");
    } finally {
      setBusyId(null);
    }
  };

  const submitConsultation = async (e) => {
    e.preventDefault();
    if (!consultTarget || busyId) return;
    const f = new FormData(e.currentTarget);
    setBusyId(consultTarget.id);
    try {
      await appointmentsApi.recordConsultation({
        appointmentId: consultTarget.id,
        report: String(f.get("report") || "").trim() || undefined,
        markCompleted: f.get("markCompleted") === "on",
      });
      notify("Compte-rendu de consultation enregistré");
      setConsultTarget(null);
      await load();
      onChanged?.();
    } catch (err) {
      notify(err.message || "Erreur lors de l’enregistrement", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="surface table-card">
      <div className="table-toolbar">
        <div>
          <h2>Rendez-vous</h2>
          <p>Retrouvez et gérez vos consultations.</p>
        </div>
        <div className="toolbar-controls">
          <input
            aria-label="Rechercher un rendez-vous"
            placeholder="Rechercher..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
          {isDoctor && !limitPreview && (
            <>
              <select
                aria-label="Vue agenda"
                value={view}
                onChange={(e) => {
                  setView(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">Tout l’agenda</option>
                <option value="day">Jour</option>
                <option value="week">Semaine</option>
                <option value="month">Mois</option>
              </select>
              {view !== "all" && (
                <input
                  type="date"
                  aria-label="Date agenda"
                  value={anchorDate}
                  onChange={(e) => setAnchorDate(e.target.value)}
                />
              )}
            </>
          )}
          <select
            aria-label="Filtrer par statut"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">Tous les statuts</option>
            {["PLANNED", "CONFIRMED", "COMPLETED", "CANCELLED", "ABSENT"].map((k) => (
              <option key={k} value={k}>
                {STATUS_LABELS[k]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">
          <p>Chargement des rendez-vous...</p>
        </div>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>{isPatient ? "Médecin" : "Patient"}</th>
                <th>Date</th>
                <th>Heure</th>
                <th>Statut</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div className={isPatient ? "appt-person-cell" : ""}>
                      {isPatient && (
                        <DoctorAvatar
                          src={a.doctor?.profileImageUrl}
                          firstName={a.doctor?.firstName}
                          lastName={a.doctor?.lastName}
                          decorative
                          className="appt-doctor-avatar"
                        />
                      )}
                      <div>
                        <b>
                          {isPatient
                            ? `Dr ${a.doctor?.firstName || ""} ${a.doctor?.lastName || ""}`
                            : `${a.patient?.firstName || ""} ${a.patient?.lastName || ""}`}
                        </b>
                        <small>
                          {isPatient
                            ? `${a.doctor?.specialty?.name || ""} ${a.reason ? `· ${a.reason}` : ""}`
                            : a.reason || "Consultation"}
                        </small>
                        {a.consultation?.report && (
                          <small style={{ display: "block", color: "#0d938a" }}>
                            Compte-rendu : {a.consultation.report}
                          </small>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>{a.date}</td>
                  <td>
                    {a.startTime} – {a.endTime}
                  </td>
                  <td>
                    <StatusBadge value={a.status} />
                  </td>
                  <td>
                    {isPatient ? (
                      <div className="row-actions">
                        {["PLANNED", "CONFIRMED"].includes(a.status) && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === a.id}
                              onClick={() => openReschedule(a)}
                            >
                              Modifier
                            </button>
                            <button
                              type="button"
                              disabled={busyId === a.id}
                              onClick={() => handleStatusChange(a, "CANCELLED")}
                            >
                              Annuler
                            </button>
                          </>
                        )}
                        {a.status === "COMPLETED" && !a.evaluation && (
                          <button
                            type="button"
                            onClick={() => setReviewTarget(a)}
                          >
                            Donner un avis
                          </button>
                        )}
                        {a.evaluation && (
                          <small className="muted">Noté {a.evaluation.rating}/5</small>
                        )}
                      </div>
                    ) : (
                      <div className="row-actions">
                        {a.allowedDoctorTransitions?.map((nextStatus) => (
                          <button
                            type="button"
                            key={nextStatus}
                            disabled={busyId === a.id}
                            onClick={() => handleStatusChange(a, nextStatus)}
                          >
                            {nextStatus === "CONFIRMED"
                              ? "Confirmer"
                              : nextStatus === "CANCELLED"
                                ? a.status === "PLANNED"
                                  ? "Refuser"
                                  : "Annuler"
                                : nextStatus === "COMPLETED"
                                  ? "Terminer"
                                  : "Absent"}
                          </button>
                        ))}
                        {["CONFIRMED", "COMPLETED"].includes(a.status) &&
                          !a.consultation && (
                            <button
                              type="button"
                              onClick={() => setConsultTarget(a)}
                            >
                              Consultation
                            </button>
                          )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !items.length && (
        <div className="empty-state">
          <CalendarDays />
          <h3>Aucun rendez-vous</h3>
          <p>Aucun résultat ne correspond à votre recherche.</p>
        </div>
      )}

      {!limitPreview && meta.totalPages > 1 && (
        <div className="button-row" style={{ marginTop: 16 }}>
          <button
            type="button"
            className="button button-outline button-small"
            disabled={!meta.hasPrev}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Précédent
          </button>
          <span className="muted">
            Page {meta.page} / {meta.totalPages}
          </span>
          <button
            type="button"
            className="button button-outline button-small"
            disabled={!meta.hasNext}
            onClick={() => setPage((p) => p + 1)}
          >
            Suivant
          </button>
        </div>
      )}

      {rescheduleTarget && (
        <form className="inline-form" onSubmit={submitReschedule}>
          <h3>
            Replanifier le rendez-vous avec Dr {rescheduleTarget.doctor?.firstName}{" "}
            {rescheduleTarget.doctor?.lastName}
          </h3>
          <label className="field">
            Nouvelle date
            <input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={rescheduleDate}
              onChange={(e) => handleRescheduleDateChange(e.target.value)}
              required
            />
          </label>
          <div className="slot-grid">
            {rescheduleSlots.map((s) => (
              <button
                type="button"
                key={s.startTime}
                disabled={!s.available}
                className={rescheduleSlot === s.startTime ? "selected" : ""}
                onClick={() => setRescheduleSlot(s.startTime)}
              >
                {s.startTime}
              </button>
            ))}
          </div>
          <div className="button-row">
            <button
              type="button"
              className="button button-outline"
              onClick={() => setRescheduleTarget(null)}
            >
              Fermer
            </button>
            <button
              type="submit"
              disabled={!rescheduleSlot || busyId === rescheduleTarget.id}
              className="button button-primary"
            >
              Enregistrer le nouvel horaire
            </button>
          </div>
        </form>
      )}

      {reviewTarget && (
        <form className="inline-form" onSubmit={submitReview}>
          <h3>
            Donner mon avis — Dr {reviewTarget.doctor?.firstName}{" "}
            {reviewTarget.doctor?.lastName}
          </h3>
          <label className="field">
            Note
            <select name="note" defaultValue="5">
              <option value="5">5 étoiles</option>
              <option value="4">4 étoiles</option>
              <option value="3">3 étoiles</option>
              <option value="2">2 étoiles</option>
              <option value="1">1 étoile</option>
            </select>
          </label>
          <label className="field">
            Commentaire
            <textarea name="commentaire" required />
          </label>
          <div className="button-row">
            <button
              type="button"
              className="button button-outline"
              onClick={() => setReviewTarget(null)}
            >
              Annuler
            </button>
            <button className="button button-primary" type="submit">
              Envoyer
            </button>
          </div>
        </form>
      )}

      {cancelTarget && (
        <form
          className="inline-form"
          role="dialog"
          aria-labelledby="cancel-dialog-title"
          onSubmit={submitCancellation}
        >
          <h3 id="cancel-dialog-title">
            Confirmer l’annulation —{" "}
            {isPatient
              ? `Dr ${cancelTarget.doctor?.firstName} ${cancelTarget.doctor?.lastName}`
              : `${cancelTarget.patient?.firstName} ${cancelTarget.patient?.lastName}`}
          </h3>
          <p className="muted">
            Rendez-vous du {cancelTarget.date} à {cancelTarget.startTime}.
          </p>
          <label className="field">
            Motif d’annulation (facultatif)
            <textarea
              rows={2}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Précisez la raison de l’annulation..."
            />
          </label>
          <div className="button-row">
            <button
              type="button"
              className="button button-outline"
              onClick={() => {
                setCancelTarget(null);
                setCancelReason("");
              }}
            >
              Conserver le rendez-vous
            </button>
            <button className="button button-primary" type="submit" disabled={busyId === cancelTarget.id}>
              Confirmer l’annulation
            </button>
          </div>
        </form>
      )}

      {consultTarget && (
        <form className="inline-form" onSubmit={submitConsultation}>
          <h3>
            Enregistrer la consultation — {consultTarget.patient?.firstName}{" "}
            {consultTarget.patient?.lastName}
          </h3>
          <label className="field">
            Compte-rendu médical
            <textarea
              name="report"
              rows={4}
              placeholder="Observations cliniques, recommandations..."
              required
            />
          </label>
          {consultTarget.status === "CONFIRMED" && (
            <label className="check-line">
              <input type="checkbox" name="markCompleted" defaultChecked />{" "}
              Marquer le rendez-vous comme terminé
            </label>
          )}
          <div className="button-row">
            <button
              type="button"
              className="button button-outline"
              onClick={() => setConsultTarget(null)}
            >
              Annuler
            </button>
            <button className="button button-primary" type="submit">
              Enregistrer la consultation
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
