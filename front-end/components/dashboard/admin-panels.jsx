import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { useApp } from "@/src/context/app-context";
import { platformApi } from "@/src/services/platformApi";
import { StatusBadge } from "./appointments-panel";

export function AdminListPanel({ type }) {
  const { refreshCatalog, notify } = useApp();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [add, setAdd] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      let res;
      if (type === "medecins") res = await platformApi.adminDoctors({ limit: 50, q: query || undefined });
      else if (type === "patients") res = await platformApi.adminPatients({ limit: 50, q: query || undefined });
      else if (type === "rendez-vous") res = await platformApi.adminAppointments({ limit: 50, q: query || undefined });
      else if (type === "specialites") res = await platformApi.listSpecialties(true);
      else if (type === "plans") res = await platformApi.listPlans(true);
      else if (type === "abonnements") res = await platformApi.adminSubscriptions({ limit: 50 });
      else if (type === "paiements") res = await platformApi.adminPayments({ limit: 50 });
      setItems(res?.data || []);
    } catch (err) {
      notify(err.message || "Erreur lors du chargement des données", "error");
    } finally {
      setLoading(false);
    }
  }, [type, query, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDoctorStatus = async (docId, status) => {
    try {
      await platformApi.adminUpdateDoctorStatus(docId, status);
      notify("Statut du médecin mis à jour");
      await load();
    } catch (err) {
      notify(err.message || "Impossible de mettre à jour le médecin", "error");
    }
  };

  const handlePatientStatus = async (userId, status) => {
    try {
      await platformApi.adminUpdateUserStatus(userId, status);
      notify("Statut du compte mis à jour");
      await load();
    } catch (err) {
      notify(err.message || "Impossible de mettre à jour le compte", "error");
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      if (type === "specialites") {
        await platformApi.adminCreateSpecialty({
          name: String(f.get("nom") || "").trim(),
          description: String(f.get("description") || "").trim() || undefined,
        });
      } else {
        await platformApi.adminCreatePlan({
          name: String(f.get("nom") || "").trim(),
          price: Number(f.get("prix")),
          durationMonths: Number(f.get("dureeMois") || 1),
          maxAppointments: f.get("maxAppointments")
            ? Number(f.get("maxAppointments"))
            : null,
        });
      }
      setAdd(false);
      await Promise.all([load(), refreshCatalog()]);
      notify("Élément ajouté");
    } catch (err) {
      notify(err.message || "Erreur lors de l’ajout", "error");
    }
  };

  const filtered = items.filter((x) =>
    !query || JSON.stringify(x).toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="surface table-card">
      <div className="table-toolbar">
        <div>
          <h2>{type.charAt(0).toUpperCase() + type.slice(1)}</h2>
          <p>Gestion des données de la plateforme.</p>
        </div>
        <div className="toolbar-controls">
          <input
            aria-label="Rechercher"
            placeholder="Rechercher..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {["specialites", "plans"].includes(type) && (
            <button
              type="button"
              className="button button-primary button-small"
              onClick={() => setAdd(!add)}
            >
              <Plus size={16} /> Ajouter
            </button>
          )}
        </div>
      </div>

      {add && (
        <form className="inline-form" onSubmit={handleAddSubmit}>
          <label className="field">
            Nom
            <input name="nom" required />
          </label>
          {type === "specialites" && (
            <label className="field">
              Description
              <input name="description" />
            </label>
          )}
          {type === "plans" && (
            <>
              <label className="field">
                Prix en DA
                <input name="prix" type="number" min="0" required />
              </label>
              <label className="field">
                Durée (mois)
                <input name="dureeMois" type="number" min="1" defaultValue="1" required />
              </label>
              <label className="field">
                Rendez-vous max (vide = illimité)
                <input name="maxAppointments" type="number" min="1" />
              </label>
            </>
          )}
          <button className="button button-primary" type="submit">
            Ajouter
          </button>
        </form>
      )}

      {loading ? (
        <div className="empty-state">
          <p>Chargement...</p>
        </div>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Nom / Référence</th>
                <th>Détails</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((x) => {
                if (type === "medecins") {
                  return (
                    <tr key={x.id}>
                      <td>
                        <b>
                          Dr {x.firstName} {x.lastName}
                        </b>
                        <small>
                          {x.email} · Licence {x.doctor?.licenseNumber}
                        </small>
                      </td>
                      <td>
                        {x.doctor?.specialty?.name || "—"} ·{" "}
                        {x.doctor?.cabinet?.city || "Sans cabinet"}
                      </td>
                      <td>
                        <StatusBadge value={x.status} />
                      </td>
                      <td>
                        <div className="row-actions">
                          {x.status !== "ACTIVE" && (
                            <button
                              type="button"
                              onClick={() => handleDoctorStatus(x.id, "ACTIVE")}
                            >
                              Activer
                            </button>
                          )}
                          {x.status !== "SUSPENDED" && (
                            <button
                              type="button"
                              onClick={() => handleDoctorStatus(x.id, "SUSPENDED")}
                            >
                              Suspendre
                            </button>
                          )}
                          {x.status === "PENDING" && (
                            <button
                              type="button"
                              onClick={() => handleDoctorStatus(x.id, "REJECTED")}
                            >
                              Refuser
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                }

                if (type === "patients") {
                  return (
                    <tr key={x.id}>
                      <td>
                        <b>
                          {x.firstName} {x.lastName}
                        </b>
                        <small>{x.email}</small>
                      </td>
                      <td>{x.phone}</td>
                      <td>
                        <StatusBadge value={x.status} />
                      </td>
                      <td>
                        <div className="row-actions">
                          {x.status !== "ACTIVE" ? (
                            <button
                              type="button"
                              onClick={() => handlePatientStatus(x.id, "ACTIVE")}
                            >
                              Activer
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handlePatientStatus(x.id, "SUSPENDED")}
                            >
                              Suspendre
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                }

                if (type === "rendez-vous") {
                  return (
                    <tr key={x.id}>
                      <td>
                        <b>
                          {x.patient?.firstName} {x.patient?.lastName} → Dr{" "}
                          {x.doctor?.firstName} {x.doctor?.lastName}
                        </b>
                        <small>{x.doctor?.specialty || ""}</small>
                      </td>
                      <td>
                        {x.date} à {x.startTime}
                      </td>
                      <td>
                        <StatusBadge value={x.status} />
                      </td>
                      <td>
                        <small className="muted">{x.reason || "Consultation"}</small>
                      </td>
                    </tr>
                  );
                }

                if (type === "specialites") {
                  return (
                    <tr key={x.id}>
                      <td>
                        <b>{x.name}</b>
                        <small>{x.description || ""}</small>
                      </td>
                      <td>{x.doctorCount} médecin(s)</td>
                      <td>
                        <StatusBadge value={x.isActive ? "ACTIVE" : "SUSPENDED"} />
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            onClick={async () => {
                              await platformApi.adminUpdateSpecialty(x.id, {
                                isActive: !x.isActive,
                              });
                              await Promise.all([load(), refreshCatalog()]);
                              notify("Spécialité mise à jour");
                            }}
                          >
                            {x.isActive ? "Désactiver" : "Activer"}
                          </button>
                          {x.doctorCount === 0 && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (!window.confirm("Supprimer cette spécialité ?")) return;
                                await platformApi.adminDeleteSpecialty(x.id);
                                await Promise.all([load(), refreshCatalog()]);
                                notify("Spécialité supprimée");
                              }}
                            >
                              Supprimer
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                }

                if (type === "plans") {
                  return (
                    <tr key={x.id}>
                      <td>
                        <b>{x.name}</b>
                        <small>{x.durationMonths} mois</small>
                      </td>
                      <td>
                        {Number(x.price).toLocaleString("fr-FR")} {x.currency}
                      </td>
                      <td>
                        <StatusBadge value={x.isActive ? "ACTIVE" : "SUSPENDED"} />
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={async () => {
                            await platformApi.adminUpdatePlan(x.id, {
                              isActive: !x.isActive,
                            });
                            await Promise.all([load(), refreshCatalog()]);
                            notify("Plan mis à jour");
                          }}
                        >
                          {x.isActive ? "Désactiver" : "Activer"}
                        </button>
                      </td>
                    </tr>
                  );
                }

                if (type === "abonnements") {
                  return (
                    <tr key={x.id}>
                      <td>
                        <b>
                          Dr {x.doctor?.user?.firstName} {x.doctor?.user?.lastName}
                        </b>
                        <small>{x.plan?.name}</small>
                      </td>
                      <td>
                        {String(x.startDate).slice(0, 10)} →{" "}
                        {String(x.endDate).slice(0, 10)}
                      </td>
                      <td>
                        <StatusBadge value={x.status} />
                      </td>
                      <td>
                        {Number(x.priceAtSubscription).toLocaleString("fr-FR")}{" "}
                        {x.currency}
                      </td>
                    </tr>
                  );
                }

                // paiements
                return (
                  <tr key={x.id}>
                    <td>
                      <b>{x.transactionReference || x.method}</b>
                      <small>
                        Dr {x.subscription?.doctor?.user?.firstName}{" "}
                        {x.subscription?.doctor?.user?.lastName} ·{" "}
                        {x.subscription?.plan?.name}
                      </small>
                    </td>
                    <td>
                      {Number(x.amount).toLocaleString("fr-FR")} {x.currency}
                    </td>
                    <td>
                      <StatusBadge value={x.status} />
                    </td>
                    <td>
                      <div className="row-actions">
                        {x.status === "PENDING" && (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                await platformApi.adminVerifyPayment(x.id, {
                                  status: "SUCCEEDED",
                                });
                                notify("Paiement validé et abonnement activé");
                                await load();
                              }}
                            >
                              Valider
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await platformApi.adminVerifyPayment(x.id, {
                                  status: "FAILED",
                                });
                                notify("Paiement refusé");
                                await load();
                              }}
                            >
                              Refuser
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
