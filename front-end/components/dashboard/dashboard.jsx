import { Link } from "react-router-dom";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarDays,
  Heart,
  UserRound,
  Settings,
  LogOut,
  UsersRound,
  Stethoscope,
  CreditCard,
  MessageSquare,
  ClipboardList,
  Clock3,
  ArrowRight,
  Plus,
  Star,
  Search,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { useDemo } from "@/src/context/demo-context";
import { DoctorCard } from "@/components/doctor/doctor-card";
import { patients, payments, subscriptions } from "@/src/data/mock";
// Change dashboard labels and navigation links for each demo role here.
const config = {
  compte: {
    name: "Espace patient",
    role: "patient",
    base: "/compte",
    items: [
      ["", "Tableau de bord", LayoutDashboard],
      ["rendez-vous", "Mes rendez-vous", CalendarDays],
      ["favoris", "Mes favoris", Heart],
      ["profil", "Mon profil", UserRound],
      ["parametres", "Paramètres", Settings],
    ],
  },
  "medecin-espace": {
    name: "Espace médecin",
    role: "medecin",
    base: "/medecin-espace",
    items: [
      ["", "Tableau de bord", LayoutDashboard],
      ["rendez-vous", "Rendez-vous", CalendarDays],
      ["planning", "Mon planning", Clock3],
      ["patients", "Mes patients", UsersRound],
      ["profil", "Mon profil", UserRound],
      ["abonnement", "Abonnement", CreditCard],
      ["avis", "Avis patients", MessageSquare],
    ],
  },
  admin: {
    name: "Administration",
    role: "admin",
    base: "/admin",
    items: [
      ["", "Tableau de bord", LayoutDashboard],
      ["medecins", "Médecins", Stethoscope],
      ["patients", "Patients", UsersRound],
      ["rendez-vous", "Rendez-vous", CalendarDays],
      ["specialites", "Spécialités", ClipboardList],
      ["plans", "Plans", CreditCard],
      ["abonnements", "Abonnements", CheckCircle2],
      ["paiements", "Paiements", CreditCard],
      ["statistiques", "Statistiques", LayoutDashboard],
      ["parametres", "Paramètres", Settings],
    ],
  },
};
const statusLabels = {
  PLANIFIE: "Planifié",
  CONFIRME: "Confirmé",
  TERMINE: "Terminé",
  ANNULE: "Annulé",
  ABSENT: "Absent",
  ACTIF: "Actif",
  EN_ATTENTE: "En attente",
  SUSPENDU: "Suspendu",
};
function Status({ value }) {
  return (
    <span className={`status status-${value}`}>
      {statusLabels[value] || value}
    </span>
  );
}
function Stats({ items }) {
  return (
    <div className="stat-grid">
      {items.map(([label, value, Icon, detail]) => (
        <div className="stat-card" key={label}>
          <span className="stat-icon">
            <Icon size={20} />
          </span>
          <span>{label}</span>
          <strong>{value}</strong>
          <small>{detail}</small>
        </div>
      ))}
    </div>
  );
}
function Title({ title, description, action }) {
  return (
    <div className="dash-heading">
      <div>
        <span className="eyebrow">VOTRE ESPACE</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
function AppointmentsTable({ items, section }) {
  const { doctors, setAppointments, appointments, notify } = useDemo();
  const [filter, setFilter] = useState("TOUS");
  const [query, setQuery] = useState("");
  const [reviewId, setReviewId] = useState(null);
  const { setReviews, reviews } = useDemo();
  const visible = items.filter(
    (a) =>
      (filter === "TOUS" || a.statut === filter) &&
      `${a.date} ${doctors.find((d) => d.id === a.doctorId)?.nom || ""} ${patients.find((p) => p.id === a.patientId)?.nom || ""}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  function change(a, statut) {
    setAppointments(
      appointments.map((x) => (x.id === a.id ? { ...x, statut } : x)),
    );
    notify("Statut du rendez-vous mis à jour");
  }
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
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            aria-label="Filtrer par statut"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="TOUS">Tous les statuts</option>
            {Object.entries(statusLabels)
              .slice(0, 5)
              .map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
          </select>
        </div>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>{section === "compte" ? "Médecin" : "Patient"}</th>
              <th>Date</th>
              <th>Heure</th>
              <th>Statut</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((a) => {
              const d = doctors.find((x) => x.id === a.doctorId);
              const p = patients.find((x) => x.id === a.patientId);
              return (
                <tr key={a.id}>
                  <td>
                    <b>
                      {section === "compte"
                        ? `Dr ${d?.prenom || ""} ${d?.nom || ""}`
                        : p?.nom || "Sarah Bensalem"}
                    </b>
                    <small>
                      {section === "compte" ? d?.specialite : a.motif}
                    </small>
                  </td>
                  <td>{a.date}</td>
                  <td>{a.heureDebut}</td>
                  <td>
                    <Status value={a.statut} />
                  </td>
                  <td>
                    {section === "compte" ? (
                      <div className="row-actions">
                        {["PLANIFIE", "CONFIRME"].includes(a.statut) && (
                          <button
                            onClick={() => {
                              if (window.confirm("Annuler ce rendez-vous ?"))
                                change(a, "ANNULE");
                            }}
                          >
                            Annuler
                          </button>
                        )}
                        {a.statut === "TERMINE" && (
                          <button onClick={() => setReviewId(a.id)}>
                            Donner un avis
                          </button>
                        )}
                      </div>
                    ) : (
                      <select
                        aria-label="Modifier le statut"
                        value={a.statut}
                        onChange={(e) => change(a, e.target.value)}
                      >
                        {[
                          "PLANIFIE",
                          "CONFIRME",
                          "TERMINE",
                          "ANNULE",
                          "ABSENT",
                        ].map((s) => (
                          <option key={s} value={s}>
                            {statusLabels[s]}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!visible.length && (
        <div className="empty-state">
          <CalendarDays />
          <h3>Aucun rendez-vous</h3>
          <p>Aucun résultat ne correspond à votre recherche.</p>
        </div>
      )}
      {reviewId && (
        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const a = appointments.find((x) => x.id === reviewId);
            setReviews([
              ...reviews,
              {
                id: Date.now(),
                doctorId: a.doctorId,
                nom: "Sarah B.",
                note: Number(f.get("note")),
                commentaire: f.get("commentaire"),
                dateEvaluation: new Date().toISOString().slice(0, 10),
              },
            ]);
            setReviewId(null);
            notify("Votre avis a été ajouté");
          }}
        >
          <h3>Donner mon avis</h3>
          <label className="field">
            Note
            <select name="note">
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
              onClick={() => setReviewId(null)}
            >
              Annuler
            </button>
            <button className="button button-primary">Envoyer</button>
          </div>
        </form>
      )}
    </div>
  );
}
function Chart({ bar = false }) {
  const data = [
    { name: "Lun", value: 8 },
    { name: "Mar", value: 14 },
    { name: "Mer", value: 11 },
    { name: "Jeu", value: 18 },
    { name: "Ven", value: 13 },
    { name: "Sam", value: 21 },
    { name: "Dim", value: 16 },
  ];
  return (
    <div className="surface chart-card">
      <div>
        <h2>Activité de la semaine</h2>
        <p>Vue d’ensemble des rendez-vous</p>
      </div>
      <div className="chart">
        <ResponsiveContainer width="100%" height="100%">
          {bar ? (
            <BarChart data={data}>
              <XAxis dataKey="name" axisLine={false} tickLine={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#0b5ed7" radius={[5, 5, 0, 0]} />
            </BarChart>
          ) : (
            <AreaChart data={data}>
              <XAxis dataKey="name" axisLine={false} tickLine={false} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#0b5ed7"
                fill="#e7f0ff"
                strokeWidth={3}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
function ProfileForm({ section }) {
  const { notify } = useDemo();
  return (
    <div className="surface form-card">
      <h2>Informations personnelles</h2>
      <p>Modifiez les informations de votre profil de démonstration.</p>
      <form
        className="form-stack"
        onSubmit={(e) => {
          e.preventDefault();
          notify("Modifications enregistrées pour cette session");
        }}
      >
        <div className="form-two">
          <label className="field">
            Prénom
            <input
              defaultValue={section === "medecin-espace" ? "Amel" : "Sarah"}
              required
            />
          </label>
          <label className="field">
            Nom
            <input
              defaultValue={
                section === "medecin-espace" ? "Benali" : "Bensalem"
              }
              required
            />
          </label>
        </div>
        <label className="field">
          Adresse e-mail
          <input type="email" defaultValue="contact@exemple.dz" required />
        </label>
        <label className="field">
          Téléphone
          <input type="tel" defaultValue="0550 12 34 56" />
        </label>
        {section === "medecin-espace" && (
          <>
            <label className="field">
              Biographie
              <textarea
                defaultValue="Médecin à l’écoute de ses patients."
                rows={3}
              />
            </label>
            <label className="field">
              Adresse du cabinet
              <input defaultValue="12, rue Didouche Mourad, Alger" />
            </label>
            <label className="field">
              Tarif de consultation
              <input type="number" defaultValue="2000" />
            </label>
          </>
        )}
        <button className="button button-primary" type="submit">
          Enregistrer les modifications
        </button>
      </form>
    </div>
  );
}
function SettingsPage() {
  const { notify } = useDemo();
  return (
    <div className="surface form-card">
      <h2>Préférences</h2>
      <p>Gérez les préférences de votre espace.</p>
      <form
        className="form-stack"
        onSubmit={(e) => {
          e.preventDefault();
          notify("Préférences enregistrées pour cette session");
        }}
      >
        <label className="check-line">
          <input type="checkbox" defaultChecked /> Recevoir les notifications de
          rendez-vous
        </label>
        <label className="check-line">
          <input type="checkbox" defaultChecked /> Recevoir les rappels de
          consultation
        </label>
        <label className="field">
          Langue
          <select defaultValue="Français">
            <option>Français</option>
            <option>Arabe</option>
          </select>
        </label>
        <button className="button button-primary">Enregistrer</button>
      </form>
    </div>
  );
}
function Planning() {
  const { notify } = useDemo();
  const [days, setDays] = useState([
    "Dimanche",
    "Lundi",
    "Mardi",
    "Mercredi",
    "Jeudi",
  ]);
  return (
    <div className="surface form-card">
      <h2>Horaires de consultation</h2>
      <p>Définissez vos disponibilités hebdomadaires.</p>
      <div className="planning-list">
        {[
          "Dimanche",
          "Lundi",
          "Mardi",
          "Mercredi",
          "Jeudi",
          "Vendredi",
          "Samedi",
        ].map((day) => (
          <div key={day}>
            <label className="check-line">
              <input
                type="checkbox"
                checked={days.includes(day)}
                onChange={() =>
                  setDays(
                    days.includes(day)
                      ? days.filter((d) => d !== day)
                      : [...days, day],
                  )
                }
              />
              {day}
            </label>
            <input
              aria-label={`Début ${day}`}
              type="time"
              defaultValue="08:00"
              disabled={!days.includes(day)}
            />
            <span>à</span>
            <input
              aria-label={`Fin ${day}`}
              type="time"
              defaultValue="16:00"
              disabled={!days.includes(day)}
            />
          </div>
        ))}
      </div>
      <label className="field">
        Ajouter une indisponibilité
        <input type="date" />
      </label>
      <button
        className="button button-primary"
        onClick={() => notify("Planning enregistré pour cette session")}
      >
        Enregistrer le planning
      </button>
    </div>
  );
}
function AdminList({ type }) {
  const {
    doctors,
    setDoctors,
    specialites,
    setSpecialites,
    plans,
    setPlans,
    notify,
  } = useDemo();
  const [query, setQuery] = useState("");
  const [add, setAdd] = useState(false);
  const source =
    type === "medecins"
      ? doctors
      : type === "patients"
        ? patients
        : type === "specialites"
          ? specialites.map((nom, i) => ({ id: i, nom }))
          : type === "plans"
            ? plans
            : type === "abonnements"
              ? subscriptions
              : payments;
  const list = source.filter((x) =>
    JSON.stringify(x).toLowerCase().includes(query.toLowerCase()),
  );
  function toggleDoctor(d, status) {
    setDoctors(
      doctors.map((x) => (x.id === d.id ? { ...x, statutCompte: status } : x)),
    );
    notify("Statut du médecin mis à jour");
  }
  return (
    <div className="surface table-card">
      <div className="table-toolbar">
        <div>
          <h2>{type.charAt(0).toUpperCase() + type.slice(1)}</h2>
          <p>Gestion des données de démonstration</p>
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
              className="button button-primary button-small"
              onClick={() => setAdd(!add)}
            >
              <Plus size={16} /> Ajouter
            </button>
          )}
        </div>
      </div>
      {add && (
        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (type === "specialites")
              setSpecialites([...specialites, f.get("nom")]);
            else
              setPlans([
                ...plans,
                {
                  id: String(Date.now()),
                  nom: f.get("nom"),
                  prix: Number(f.get("prix")),
                  dureeMois: 1,
                  nbMaxRendezVous: 50,
                  actif: true,
                },
              ]);
            setAdd(false);
            notify("Élément ajouté");
          }}
        >
          <label className="field">
            Nom
            <input name="nom" required />
          </label>
          {type === "plans" && (
            <label className="field">
              Prix en DA
              <input name="prix" type="number" min="0" required />
            </label>
          )}
          <button className="button button-primary">Ajouter</button>
        </form>
      )}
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
            {list.map((x, i) => (
              <tr key={x.id || i}>
                <td>
                  <b>
                    {x.prenom
                      ? `Dr ${x.prenom} ${x.nom}`
                      : x.nom || x.medecin || x.reference}
                  </b>
                  <small>{x.email || x.ville || ""}</small>
                </td>
                <td>
                  {x.specialite ||
                    x.plan ||
                    (x.prix
                      ? `${x.prix} DA`
                      : x.montant
                        ? `${x.montant} DA`
                        : x.telephone || "—")}
                </td>
                <td>
                  <Status
                    value={
                      x.statutCompte ||
                      x.statut ||
                      (x.actif ? "ACTIF" : "ACTIF")
                    }
                  />
                </td>
                <td>
                  <div className="row-actions">
                    {type === "medecins" ? (
                      <>
                        <button onClick={() => toggleDoctor(x, "ACTIF")}>
                          Activer
                        </button>
                        <button onClick={() => toggleDoctor(x, "SUSPENDU")}>
                          Suspendre
                        </button>
                      </>
                    ) : type === "specialites" ? (
                      <button
                        onClick={() => {
                          if (window.confirm("Supprimer cette spécialité ?"))
                            setSpecialites(
                              specialites.filter((s) => s !== x.nom),
                            );
                        }}
                      >
                        Supprimer
                      </button>
                    ) : type === "plans" ? (
                      <button
                        onClick={() => {
                          setPlans(
                            plans.map((p) =>
                              p.id === x.id ? { ...p, actif: !p.actif } : p,
                            ),
                          );
                          notify("Plan mis à jour");
                        }}
                      >
                        {x.actif ? "Désactiver" : "Activer"}
                      </button>
                    ) : (
                      <button
                        onClick={() => notify("Détails de démonstration")}
                      >
                        Détails
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
export function Dashboard({ section, page = "" }) {
  const c = config[section];
  const { role, setRole, doctors, appointments, favorites, reviews, notify } =
    useDemo();
  const { pathname } = useLocation();
  const patientAppointments = appointments.filter((a) => a.patientId === "1");
  const doctorAppointments = appointments.filter((a) => a.doctorId === "1");
  const relevant =
    section === "compte"
      ? patientAppointments
      : section === "medecin-espace"
        ? doctorAppointments
        : appointments;
  const item = c.items.find(([path]) => path === page);
  if (role !== c.role)
    return (
      <main className="auth-bg">
        <div className="auth-card centered">
          <span className="eyebrow">DÉMONSTRATION</span>
          <h1>Accédez à {c.name.toLowerCase()}</h1>
          <p>
            Choisissez cet espace de démonstration pour explorer son interface.
            Cet accès ne constitue pas une authentification sécurisée.
          </p>
          <button
            className="button button-primary"
            onClick={() => setRole(c.role)}
          >
            Explorer {c.name.toLowerCase()} <ArrowRight size={16} />
          </button>
          <p>
            <Link to="/login" className="text-link">
              Choisir un autre espace
            </Link>
          </p>
        </div>
      </main>
    );
  let content;
  if (!page) {
    content = (
      <>
        <Title
          title={
            section === "compte"
              ? "Bonjour Sarah,"
              : section === "medecin-espace"
                ? "Bonjour Dr Benali,"
                : "Bonjour, administrateur"
          }
          description={
            section === "compte"
              ? "Prenez soin de vous, nous nous occupons du reste."
              : "Voici un aperçu de votre activité aujourd’hui."
          }
          action={
            section === "compte" ? (
              <Link to="/search" className="button button-primary">
                <Plus size={16} /> Prendre rendez-vous
              </Link>
            ) : null
          }
        />
        <Stats
          items={
            section === "compte"
              ? [
                  [
                    "Rendez-vous à venir",
                    relevant.filter((a) =>
                      ["PLANIFIE", "CONFIRME"].includes(a.statut),
                    ).length,
                    CalendarDays,
                    "Vos prochaines consultations",
                  ],
                  [
                    "Consultations passées",
                    relevant.filter((a) => a.statut === "TERMINE").length,
                    CheckCircle2,
                    "Votre historique",
                  ],
                  [
                    "Médecins favoris",
                    favorites.length,
                    Heart,
                    "Vos praticiens enregistrés",
                  ],
                ]
              : [
                  [
                    "Rendez-vous",
                    relevant.length,
                    CalendarDays,
                    "Toutes les consultations",
                  ],
                  [
                    "Patients",
                    section === "admin" ? patients.length : 8,
                    UsersRound,
                    "Patients suivis",
                  ],
                  [
                    section === "admin" ? "Médecins" : "Avis patients",
                    section === "admin" ? doctors.length : reviews.length,
                    section === "admin" ? Stethoscope : Star,
                    "Sur la plateforme",
                  ],
                  [
                    "Confirmés",
                    relevant.filter((a) => a.statut === "CONFIRME").length,
                    CheckCircle2,
                    "Rendez-vous confirmés",
                  ],
                ]
          }
        />
        <div className="dash-grid">
          <Chart bar={section === "admin"} />
          <div className="surface quick-card">
            <h2>Accès rapide</h2>
            <p>Les actions dont vous avez besoin.</p>
            {c.items.slice(1, 5).map(([path, label, Icon]) => (
              <Link key={path} to={`${c.base}/${path}`}>
                <Icon size={18} />
                {label}
                <ArrowRight size={16} />
              </Link>
            ))}
          </div>
        </div>
        <AppointmentsTable items={relevant.slice(0, 5)} section={section} />
      </>
    );
  } else if (page === "rendez-vous")
    content = (
      <>
        <Title
          title={item?.[1]}
          description="Tous vos rendez-vous en un seul endroit."
        />
        <AppointmentsTable items={relevant} section={section} />
      </>
    );
  else if (page === "favoris")
    content = (
      <>
        <Title
          title="Mes médecins favoris"
          description="Retrouvez facilement les médecins que vous avez enregistrés."
        />
        {favorites.length ? (
          <div className="results-grid">
            {doctors
              .filter((d) => favorites.includes(d.id))
              .map((d) => (
                <DoctorCard key={d.id} doctor={d} />
              ))}
          </div>
        ) : (
          <div className="surface empty-state">
            <Heart />
            <h3>Aucun médecin favori</h3>
            <p>Enregistrez vos praticiens pour les retrouver ici.</p>
            <Link className="button button-primary" to="/search">
              Trouver un médecin
            </Link>
          </div>
        )}
      </>
    );
  else if (page === "profil")
    content = (
      <>
        <Title
          title="Mon profil"
          description="Gérez vos informations personnelles."
        />
        <ProfileForm section={section} />
      </>
    );
  else if (page === "parametres")
    content = (
      <>
        <Title
          title="Paramètres"
          description="Personnalisez votre expérience."
        />
        <SettingsPage />
      </>
    );
  else if (page === "planning")
    content = (
      <>
        <Title
          title="Mon planning"
          description="Organisez vos disponibilités."
        />
        <Planning />
      </>
    );
  else if (page === "statistiques")
    content = (
      <>
        <Title
          title="Statistiques"
          description="Suivez l’activité de la plateforme."
        />
        <Stats
          items={[
            [
              "Médecins",
              doctors.length,
              Stethoscope,
              "Professionnels inscrits",
            ],
            ["Patients", patients.length, UsersRound, "Patients inscrits"],
            ["Rendez-vous", appointments.length, CalendarDays, "Consultations"],
            ["Avis", reviews.length, Star, "Avis déposés"],
          ]}
        />
        <Chart bar />
      </>
    );
  else if (page === "abonnement")
    content = (
      <>
        <Title
          title="Mon abonnement"
          description="Gérez votre formule et vos paiements."
        />
        <div className="surface form-card">
          <span className="eyebrow">FORMULE ACTUELLE</span>
          <h2>
            Professionnel <Status value="ACTIF" />
          </h2>
          <p>Votre abonnement est actif jusqu’au 31 décembre 2026.</p>
          <Link className="button button-outline" to="/tarifs">
            Voir les formules
          </Link>
          <h3>Historique des paiements</h3>
          {payments.map((p) => (
            <div className="summary-total" key={p.id}>
              <span>
                {p.datePaiement} · {p.reference}
              </span>
              <b>{p.montant} DA</b>
            </div>
          ))}
        </div>
      </>
    );
  else if (page === "avis")
    content = (
      <>
        <Title
          title="Avis patients"
          description="Les retours de vos patients."
        />
        <div className="surface form-card">
          {reviews
            .filter((r) => r.doctorId === "1")
            .map((r) => (
              <div className="profile-review" key={r.id}>
                <b>{r.nom}</b>
                <span className="review-stars">★★★★★</span>
                <p>{r.commentaire}</p>
              </div>
            ))}
        </div>
      </>
    );
  else if (
    (section === "admin" &&
      [
        "medecins",
        "patients",
        "specialites",
        "plans",
        "abonnements",
        "paiements",
      ].includes(page)) ||
    (section === "medecin-espace" && page === "patients")
  )
    content = (
      <>
        <Title
          title={item?.[1]}
          description="Consultez et gérez les données de votre espace."
        />
        <AdminList type={page} />
      </>
    );
  else
    content = (
      <div className="empty-state">
        <h2>Page introuvable</h2>
        <Link to={c.base}>Retour au tableau de bord</Link>
      </div>
    );
  return (
    <main className="dashboard">
      <div className="dashboard-inner">
        <aside className="dashboard-sidebar">
          <span className="sidebar-label">{c.name}</span>
          <div className="sidebar-user">
            <span>
              {section === "compte"
                ? "SB"
                : section === "medecin-espace"
                  ? "AB"
                  : "AD"}
            </span>
            <div>
              <b>
                {section === "compte"
                  ? "Sarah Bensalem"
                  : section === "medecin-espace"
                    ? "Dr Amel Benali"
                    : "Administrateur"}
              </b>
              <small>Compte de démonstration</small>
            </div>
          </div>
          <nav aria-label={c.name}>
            {c.items.map(([path, label, Icon]) => (
              <Link
                to={path ? `${c.base}/${path}` : c.base}
                className={
                  pathname === (path ? `${c.base}/${path}` : c.base)
                    ? "active"
                    : ""
                }
                key={label}
              >
                <Icon size={18} />
                {label}
              </Link>
            ))}
          </nav>
          <button
            className="sidebar-logout"
            onClick={() => {
              setRole(null);
              notify("Espace de démonstration fermé");
            }}
          >
            <LogOut size={18} /> Quitter l’espace
          </button>
        </aside>
        <section className="dashboard-main">
          <div className="breadcrumbs">
            <Link to="/">Accueil</Link>
            <ChevronRight size={14} />
            {c.name}
            {page && (
              <>
                {" "}
                <ChevronRight size={14} /> {item?.[1]}
              </>
            )}
          </div>
          {content}
        </section>
      </div>
    </main>
  );
}
