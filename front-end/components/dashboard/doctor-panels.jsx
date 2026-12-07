import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useApp } from "@/src/context/app-context";
import { doctorsApi } from "@/src/services/doctorsApi";
import { appointmentsApi } from "@/src/services/appointmentsApi";
import { platformApi } from "@/src/services/platformApi";
import { ORDERED_WEEKDAYS, WEEKDAY_LABELS } from "@/src/utils/mappers";
import { StatusBadge } from "./appointments-panel";

export function PlanningPanel() {
  const { notify } = useApp();
  const [rows, setRows] = useState(() =>
    ORDERED_WEEKDAYS.map((day) => ({
      dayOfWeek: day,
      enabled: ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY"].includes(day),
      startTime: "08:00",
      endTime: "16:00",
    })),
  );
  const [unavailabilities, setUnavailabilities] = useState([]);
  const [unavailDate, setUnavailDate] = useState("");
  const [unavailReason, setUnavailReason] = useState("");
  const [cancelConflicts, setCancelConflicts] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [schedRes, unavRes] = await Promise.all([
        doctorsApi.getMySchedules(),
        doctorsApi.getMyUnavailabilities(),
      ]);
      const schedules = schedRes.data || [];
      if (schedules.length > 0) {
        setRows(
          ORDERED_WEEKDAYS.map((day) => {
            const match = schedules.find((s) => s.dayOfWeek === day && s.isActive);
            return {
              dayOfWeek: day,
              enabled: Boolean(match),
              startTime: match?.startTime || "08:00",
              endTime: match?.endTime || "16:00",
            };
          }),
        );
      }
      setUnavailabilities(unavRes.data || []);
    } catch (err) {
      notify(err.message || "Erreur lors du chargement du planning", "error");
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveSchedule = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const payload = rows
        .filter((r) => r.enabled)
        .map((r) => ({
          dayOfWeek: r.dayOfWeek,
          startTime: r.startTime,
          endTime: r.endTime,
          isActive: true,
        }));
      await doctorsApi.replaceMySchedules(payload);
      notify("Planning hebdomadaire enregistré");
      await load();
    } catch (err) {
      notify(err.message || "Erreur lors de l’enregistrement du planning", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleAddUnavailability = async (e) => {
    e.preventDefault();
    if (!unavailDate || saving) return;
    setSaving(true);
    try {
      const res = await doctorsApi.createUnavailability({
        date: unavailDate,
        reason: unavailReason.trim() || undefined,
        cancelConflicts,
      });
      const cancelled = res.data?.cancelledCount || 0;
      notify(
        cancelled > 0
          ? `Indisponibilité ajoutée (${cancelled} rendez-vous annulé(s))`
          : "Indisponibilité enregistrée",
      );
      setUnavailDate("");
      setUnavailReason("");
      await load();
    } catch (err) {
      notify(err.message || "Impossible d’ajouter cette indisponibilité", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUnavailability = async (id) => {
    try {
      await doctorsApi.deleteUnavailability(id);
      notify("Indisponibilité supprimée");
      await load();
    } catch (err) {
      notify(err.message || "Impossible de supprimer", "error");
    }
  };

  return (
    <div className="form-stack">
      <div className="surface form-card">
        <h2>Horaires de consultation</h2>
        <p>Définissez vos disponibilités hebdomadaires.</p>
        <div className="planning-list">
          {rows.map((r, idx) => (
            <div key={r.dayOfWeek}>
              <label className="check-line">
                <input
                  type="checkbox"
                  checked={r.enabled}
                  onChange={() =>
                    setRows((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, enabled: !item.enabled } : item,
                      ),
                    )
                  }
                />
                {WEEKDAY_LABELS[r.dayOfWeek]}
              </label>
              <input
                aria-label={`Début ${WEEKDAY_LABELS[r.dayOfWeek]}`}
                type="time"
                value={r.startTime}
                disabled={!r.enabled}
                onChange={(e) =>
                  setRows((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, startTime: e.target.value } : item,
                    ),
                  )
                }
              />
              <span>à</span>
              <input
                aria-label={`Fin ${WEEKDAY_LABELS[r.dayOfWeek]}`}
                type="time"
                value={r.endTime}
                disabled={!r.enabled}
                onChange={(e) =>
                  setRows((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, endTime: e.target.value } : item,
                    ),
                  )
                }
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          className="button button-primary"
          disabled={saving}
          onClick={handleSaveSchedule}
        >
          {saving ? "Enregistrement..." : "Enregistrer le planning"}
        </button>
      </div>

      <div className="surface form-card">
        <h2>Périodes d’indisponibilité</h2>
        <p>Bloquez une journée exceptionnelle (congé, formation...).</p>
        <form className="form-stack" onSubmit={handleAddUnavailability}>
          <div className="form-two">
            <label className="field">
              Date d’indisponibilité
              <input
                type="date"
                value={unavailDate}
                onChange={(e) => setUnavailDate(e.target.value)}
                required
              />
            </label>
            <label className="field">
              Motif (facultatif)
              <input
                value={unavailReason}
                onChange={(e) => setUnavailReason(e.target.value)}
                placeholder="Ex. Congé, congrès médical"
              />
            </label>
          </div>
          <label className="check-line">
            <input
              type="checkbox"
              checked={cancelConflicts}
              onChange={(e) => setCancelConflicts(e.target.checked)}
            />{" "}
            Annuler automatiquement les rendez-vous déjà prévus ce jour-là
          </label>
          <button type="submit" className="button button-outline" disabled={saving}>
            Ajouter une indisponibilité
          </button>
        </form>

        {unavailabilities.length > 0 && (
          <div style={{ marginTop: 16 }}>
            {unavailabilities.map((u) => (
              <div className="summary-total" key={u.id}>
                <span>
                  {String(u.startAt).slice(0, 10)}{" "}
                  {u.reason ? `· ${u.reason}` : ""}
                </span>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => handleDeleteUnavailability(u.id)}
                >
                  Supprimer
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function DoctorPatientsPanel() {
  const { notify } = useApp();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    doctorsApi
      .getMyPatients()
      .then((res) => {
        if (active) setPatients(res.data || []);
      })
      .catch((err) => notify(err.message || "Erreur de chargement", "error"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [notify]);

  const visible = patients.filter((p) =>
    `${p.firstName} ${p.lastName} ${p.email}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="surface table-card">
      <div className="table-toolbar">
        <div>
          <h2>Mes patients</h2>
          <p>Patients ayant pris rendez-vous avec votre cabinet.</p>
        </div>
        <div className="toolbar-controls">
          <input
            aria-label="Rechercher un patient"
            placeholder="Rechercher..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>
      {loading ? (
        <div className="empty-state">
          <p>Chargement...</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="empty-state">
          <h3>Aucun patient</h3>
          <p>Vos patients apparaîtront ici dès leur premier rendez-vous.</p>
        </div>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Patient</th>
                <th>Téléphone</th>
                <th>Consultations</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <tr key={p.id}>
                  <td>
                    <b>
                      {p.firstName} {p.lastName}
                    </b>
                    <small>{p.email}</small>
                  </td>
                  <td>{p.phone}</td>
                  <td>
                    {p.completedAppointments} terminée(s) / {p.totalAppointments} total
                  </td>
                  <td>
                    <StatusBadge value={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function DoctorSubscriptionPanel() {
  const { plans, notify } = useApp();
  const [searchParams] = useSearchParams();
  const initialPlanId = searchParams.get("planId") || "";

  const [activeSub, setActiveSub] = useState(null);
  const [history, setHistory] = useState([]);
  const [payments, setPayments] = useState([]);
  const [selectedPlanId, setSelectedPlanId] = useState(initialPlanId);
  const [method, setMethod] = useState("CARD");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [subRes, payRes] = await Promise.all([
        platformApi.getMySubscriptions(),
        platformApi.getMyPayments(),
      ]);
      setActiveSub(subRes.data?.active || null);
      setHistory(subRes.data?.history || []);
      setPayments(payRes.data || []);
    } catch (err) {
      notify(err.message || "Erreur lors du chargement des abonnements", "error");
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubscribe = async (planId) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await platformApi.subscribe(planId);
      const sub = res.data;
      notify("Souscription créée. Vous pouvez maintenant procéder au paiement.");
      if (sub.status === "PENDING") {
        setSelectedPlanId("");
      }
      await load();
    } catch (err) {
      notify(err.message || "Erreur lors de la souscription", "error");
    } finally {
      setBusy(false);
    }
  };

  const handlePay = async (subscriptionId, simulateOutcome = "SUCCEEDED") => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await platformApi.processPayment({
        subscriptionId,
        method,
        provider: "mock",
        simulateOutcome:
          method === "CASH" || method === "BANK_TRANSFER" ? "PENDING" : simulateOutcome,
      });
      notify(res.message || "Paiement traité");
      await load();
    } catch (err) {
      notify(err.message || "Échec du traitement du paiement", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleCancelSub = async (id) => {
    if (!window.confirm("Annuler cet abonnement ?")) return;
    setBusy(true);
    try {
      await platformApi.cancelSubscription(id);
      notify("Abonnement annulé");
      await load();
    } catch (err) {
      notify(err.message || "Impossible d’annuler", "error");
    } finally {
      setBusy(false);
    }
  };

  const pendingSub = history.find((s) => s.status === "PENDING");

  return (
    <div className="form-stack">
      <div className="surface form-card">
        <span className="eyebrow">FORMULE ACTUELLE</span>
        {activeSub ? (
          <>
            <h2>
              {activeSub.plan?.name} <StatusBadge value={activeSub.status} />
            </h2>
            <p>
              Actif jusqu’au {String(activeSub.endDate).slice(0, 10)} ·{" "}
              {activeSub.maxAppointments
                ? `${activeSub.maxAppointments} rendez-vous max`
                : "Rendez-vous illimités"}
            </p>
            <div className="button-row" style={{ marginTop: 12 }}>
              <Link className="button button-outline" to="/tarifs">
                Voir les formules
              </Link>
              <button
                type="button"
                className="button button-outline"
                disabled={busy}
                onClick={() => handleCancelSub(activeSub.id)}
              >
                Annuler l’abonnement
              </button>
            </div>
          </>
        ) : (
          <>
            <h2>Aucun abonnement actif</h2>
            <p>Choisissez une formule ci-dessous pour activer votre abonnement.</p>
          </>
        )}
      </div>

      {pendingSub && (
        <div className="surface form-card">
          <span className="eyebrow">PAIEMENT EN ATTENTE</span>
          <h2>
            Formule {pendingSub.plan?.name} —{" "}
            {pendingSub.priceAtSubscription.toLocaleString("fr-FR")}{" "}
            {pendingSub.currency}
          </h2>
          <p className="muted">
            Mode développement : aucun débit bancaire réel n’est effectué.
          </p>
          <label className="field">
            Mode de paiement
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="CARD">Carte (Simulation)</option>
              <option value="MOBILE_WALLET">Portefeuille mobile (Simulation)</option>
              <option value="BANK_TRANSFER">Virement bancaire (Validation admin)</option>
              <option value="CASH">Espèces (Validation admin)</option>
            </select>
          </label>
          <div className="button-row">
            <button
              type="button"
              className="button button-primary"
              disabled={busy}
              onClick={() => handlePay(pendingSub.id, "SUCCEEDED")}
            >
              {method === "CASH" || method === "BANK_TRANSFER"
                ? "Enregistrer le paiement hors ligne"
                : "Simuler paiement réussi"}
            </button>
            {method !== "CASH" && method !== "BANK_TRANSFER" && (
              <button
                type="button"
                className="button button-outline"
                disabled={busy}
                onClick={() => handlePay(pendingSub.id, "FAILED")}
              >
                Simuler échec
              </button>
            )}
          </div>
        </div>
      )}

      <div className="surface form-card">
        <h2>Souscrire ou changer de formule</h2>
        <div className="form-stack">
          <label className="field">
            Choisir une formule
            <select
              value={selectedPlanId}
              onChange={(e) => setSelectedPlanId(e.target.value)}
            >
              <option value="">Sélectionnez un plan</option>
              {plans
                .filter((p) => p.isActive)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {Number(p.price).toLocaleString("fr-FR")} {p.currency} /{" "}
                    {p.durationMonths} mois
                  </option>
                ))}
            </select>
          </label>
          <button
            type="button"
            className="button button-primary"
            disabled={!selectedPlanId || busy}
            onClick={() => handleSubscribe(selectedPlanId)}
          >
            Souscrire à cette formule
          </button>
        </div>

        <h3 style={{ marginTop: 24 }}>Historique des paiements</h3>
        {payments.length === 0 ? (
          <p className="muted">Aucun paiement enregistré.</p>
        ) : (
          payments.map((p) => (
            <div className="summary-total" key={p.id}>
              <span>
                {String(p.paidAt || p.createdAt).slice(0, 10)} ·{" "}
                {p.transactionReference || p.method} · <StatusBadge value={p.status} />
              </span>
              <b>
                {Number(p.amount).toLocaleString("fr-FR")} {p.currency}
              </b>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function DoctorReviewsPanel() {
  const { notify } = useApp();
  const [data, setData] = useState({ averageRating: 0, reviewCount: 0, items: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    appointmentsApi
      .getMyEvaluations()
      .then((res) => {
        if (active && res.data) setData(res.data);
      })
      .catch((err) => notify(err.message || "Erreur chargement des avis", "error"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [notify]);

  return (
    <div className="surface form-card">
      <h2>
        Avis patients ({data.reviewCount} · Moyenne :{" "}
        {data.averageRating ? `${data.averageRating}/5` : "—"})
      </h2>
      {loading ? (
        <p className="muted">Chargement...</p>
      ) : data.items.length === 0 ? (
        <p className="muted">Aucun avis reçu pour le moment.</p>
      ) : (
        data.items.map((r) => (
          <div className="profile-review" key={r.id}>
            <b>{r.authorName}</b>
            <span className="review-stars">{"★".repeat(r.rating)}</span>
            <p>{r.comment || "Consultation évaluée."}</p>
          </div>
        ))
      )}
    </div>
  );
}
