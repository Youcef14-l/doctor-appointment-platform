import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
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
import { useApp } from "@/src/context/app-context";
import { DoctorCard } from "@/components/doctor/doctor-card";
import { appointmentsApi } from "@/src/services/appointmentsApi";
import { doctorsApi } from "@/src/services/doctorsApi";
import { platformApi } from "@/src/services/platformApi";
import { mapDoctorToUi } from "@/src/utils/mappers";
import { AppointmentsPanel } from "./appointments-panel";
import { ProfileForm } from "./profile-panel";
import {
  DoctorPatientsPanel,
  DoctorReviewsPanel,
  DoctorSubscriptionPanel,
  PlanningPanel,
} from "./doctor-panels";
import { AdminListPanel } from "./admin-panels";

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

function Chart({ data, bar = false }) {
  const series = data?.length
    ? data
    : [
        { name: "Lun", value: 0 },
        { name: "Mar", value: 0 },
        { name: "Mer", value: 0 },
        { name: "Jeu", value: 0 },
        { name: "Ven", value: 0 },
        { name: "Sam", value: 0 },
        { name: "Dim", value: 0 },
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
            <BarChart data={series}>
              <XAxis dataKey="name" axisLine={false} tickLine={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#0b5ed7" radius={[5, 5, 0, 0]} />
            </BarChart>
          ) : (
            <AreaChart data={series}>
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

function SettingsPanel() {
  const { notify } = useApp();
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    platformApi
      .getMyNotifications()
      .then((res) => setNotifications(res.data || []))
      .catch(() => {});
  }, []);

  return (
    <div className="form-stack">
      <div className="surface form-card">
        <h2>Préférences</h2>
        <p>Gérez les préférences de votre espace.</p>
        <form
          className="form-stack"
          onSubmit={(e) => {
            e.preventDefault();
            notify("Préférences enregistrées");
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

      <div className="surface form-card">
        <h2>Notifications récentes</h2>
        {notifications.length === 0 ? (
          <p className="muted">Aucune notification récente pour cette session.</p>
        ) : (
          notifications.map((n) => (
            <div className="summary-total" key={n.id}>
              <span>
                <b>{n.title}</b> — {n.message}
              </span>
              <small className="muted">{String(n.createdAt).slice(11, 16)}</small>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function FavoritesPanel() {
  const { favorites } = useApp();
  const [favoriteDoctors, setFavoriteDoctors] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!favorites.length) {
      setFavoriteDoctors([]);
      return;
    }
    let active = true;
    setLoading(true);
    Promise.all(favorites.map((id) => doctorsApi.getById(id).catch(() => null)))
      .then((results) => {
        if (!active) return;
        setFavoriteDoctors(
          results
            .filter((r) => r?.data)
            .map((r) => mapDoctorToUi(r.data)),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [favorites]);

  if (loading) {
    return (
      <div className="surface empty-state">
        <p>Chargement de vos favoris...</p>
      </div>
    );
  }

  if (!favoriteDoctors.length) {
    return (
      <div className="surface empty-state">
        <Heart />
        <h3>Aucun médecin favori</h3>
        <p>Enregistrez vos praticiens pour les retrouver ici.</p>
        <Link className="button button-primary" to="/search">
          Trouver un médecin
        </Link>
      </div>
    );
  }

  return (
    <div className="results-grid">
      {favoriteDoctors.map((d) => (
        <DoctorCard key={d.id} doctor={d} />
      ))}
    </div>
  );
}

function buildWeekChartFromAppointments(list) {
  const days = [
    { key: 1, name: "Lun" },
    { key: 2, name: "Mar" },
    { key: 3, name: "Mer" },
    { key: 4, name: "Jeu" },
    { key: 5, name: "Ven" },
    { key: 6, name: "Sam" },
    { key: 0, name: "Dim" },
  ];
  const counts = Object.fromEntries(days.map((d) => [d.key, 0]));
  for (const a of list) {
    const day = new Date(`${a.date}T12:00:00`).getDay();
    counts[day] = (counts[day] || 0) + 1;
  }
  return days.map((d) => ({ name: d.name, value: counts[d.key] }));
}

export function Dashboard({ section, page = "" }) {
  const c = config[section];
  const { user, uiRole, authLoading, logout, favorites } = useApp();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [overviewStats, setOverviewStats] = useState(null);
  const [chartData, setChartData] = useState([]);

  const loadOverview = useCallback(async () => {
    if (!user || uiRole !== c.role) return;
    try {
      if (section === "admin") {
        const res = await platformApi.adminDashboard();
        setOverviewStats(res.data?.counts || null);
        setChartData(res.data?.weeklyActivity || []);
      } else if (section === "compte") {
        const res = await appointmentsApi.listMe({ limit: 50 });
        const list = res.data || [];
        setOverviewStats({
          upcoming: list.filter((a) => ["PLANNED", "CONFIRMED"].includes(a.status)).length,
          completed: list.filter((a) => a.status === "COMPLETED").length,
          favorites: favorites.length,
        });
        setChartData(buildWeekChartFromAppointments(list));
      } else if (section === "medecin-espace") {
        const [apptRes, patRes, revRes] = await Promise.all([
          appointmentsApi.listMe({ limit: 50 }),
          doctorsApi.getMyPatients(),
          appointmentsApi.getMyEvaluations(),
        ]);
        const list = apptRes.data || [];
        setOverviewStats({
          total: list.length,
          confirmed: list.filter((a) => a.status === "CONFIRMED").length,
          patients: (patRes.data || []).length,
          reviews: revRes.data?.reviewCount || 0,
        });
        setChartData(buildWeekChartFromAppointments(list));
      }
    } catch {
      // Handled gracefully
    }
  }, [user, uiRole, c.role, section, favorites.length]);

  useEffect(() => {
    if (!page || page === "statistiques") {
      loadOverview();
    }
  }, [page, loadOverview]);

  if (authLoading) {
    return (
      <main className="auth-bg">
        <div className="auth-card centered">
          <p>Vérification de votre session...</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="auth-bg">
        <div className="auth-card centered">
          <span className="eyebrow">ACCÈS PROTÉGÉ</span>
          <h1>Connexion requise</h1>
          <p>
            Veuillez vous connecter pour accéder à votre {c.name.toLowerCase()}.
          </p>
          <Link
            className="button button-primary"
            to={`/login?redirect=${encodeURIComponent(pathname)}`}
          >
            Se connecter <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  if (uiRole !== c.role) {
    const ownSpace =
      uiRole === "medecin"
        ? "/medecin-espace"
        : uiRole === "admin"
          ? "/admin"
          : "/compte";
    return (
      <main className="auth-bg">
        <div className="auth-card centered">
          <span className="eyebrow">ACCÈS RESTREINT</span>
          <h1>Espace réservé</h1>
          <p>
            Votre compte ({user.role}) n’a pas accès à {c.name.toLowerCase()}.
          </p>
          <Link className="button button-primary" to={ownSpace}>
            Aller vers mon espace <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  const item = c.items.find(([path]) => path === page);
  const initials =
    `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || "MS";

  let content;
  if (!page) {
    content = (
      <>
        <Title
          title={
            section === "compte"
              ? `Bonjour ${user.firstName},`
              : section === "medecin-espace"
                ? `Bonjour Dr ${user.lastName},`
                : `Bonjour, ${user.firstName}`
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
        {section === "medecin-espace" && user.status === "PENDING" && (
          <div className="notice" style={{ marginBottom: 20 }}>
            Votre compte médecin est en attente de validation par un administrateur.
            Complétez votre cabinet et votre planning en attendant l’activation.
          </div>
        )}
        <Stats
          items={
            section === "compte"
              ? [
                  [
                    "Rendez-vous à venir",
                    overviewStats?.upcoming ?? 0,
                    CalendarDays,
                    "Vos prochaines consultations",
                  ],
                  [
                    "Consultations passées",
                    overviewStats?.completed ?? 0,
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
              : section === "medecin-espace"
                ? [
                    [
                      "Rendez-vous",
                      overviewStats?.total ?? 0,
                      CalendarDays,
                      "Toutes les consultations",
                    ],
                    [
                      "Patients",
                      overviewStats?.patients ?? 0,
                      UsersRound,
                      "Patients suivis",
                    ],
                    [
                      "Avis patients",
                      overviewStats?.reviews ?? 0,
                      Star,
                      "Sur la plateforme",
                    ],
                    [
                      "Confirmés",
                      overviewStats?.confirmed ?? 0,
                      CheckCircle2,
                      "Rendez-vous confirmés",
                    ],
                  ]
                : [
                    [
                      "Rendez-vous",
                      overviewStats?.totalAppointments ?? 0,
                      CalendarDays,
                      "Sur la plateforme",
                    ],
                    [
                      "Patients",
                      overviewStats?.totalPatients ?? 0,
                      UsersRound,
                      "Comptes patients",
                    ],
                    [
                      "Médecins",
                      overviewStats?.totalDoctors ?? 0,
                      Stethoscope,
                      `${overviewStats?.pendingDoctors ?? 0} en attente`,
                    ],
                    [
                      "Confirmés",
                      overviewStats?.confirmedAppointments ?? 0,
                      CheckCircle2,
                      "Rendez-vous confirmés",
                    ],
                  ]
          }
        />
        <div className="dash-grid">
          <Chart data={chartData} bar={section === "admin"} />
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
        {section === "admin" ? (
          <AdminListPanel type="rendez-vous" />
        ) : (
          <AppointmentsPanel
            section={section}
            limitPreview={5}
            onChanged={loadOverview}
          />
        )}
      </>
    );
  } else if (page === "rendez-vous" && section !== "admin") {
    content = (
      <>
        <Title
          title={item?.[1]}
          description="Tous vos rendez-vous en un seul endroit."
        />
        <AppointmentsPanel section={section} onChanged={loadOverview} />
      </>
    );
  } else if (page === "favoris" && section === "compte") {
    content = (
      <>
        <Title
          title="Mes médecins favoris"
          description="Retrouvez facilement les médecins que vous avez enregistrés."
        />
        <FavoritesPanel />
      </>
    );
  } else if (page === "profil") {
    content = (
      <>
        <Title
          title="Mon profil"
          description="Gérez vos informations personnelles."
        />
        <ProfileForm section={section} />
      </>
    );
  } else if (page === "parametres") {
    content = (
      <>
        <Title
          title="Paramètres"
          description="Personnalisez votre expérience."
        />
        <SettingsPanel />
      </>
    );
  } else if (page === "planning" && section === "medecin-espace") {
    content = (
      <>
        <Title
          title="Mon planning"
          description="Organisez vos disponibilités."
        />
        <PlanningPanel />
      </>
    );
  } else if (page === "patients" && section === "medecin-espace") {
    content = (
      <>
        <Title
          title="Mes patients"
          description="Consultez la liste de vos patients."
        />
        <DoctorPatientsPanel />
      </>
    );
  } else if (page === "abonnement" && section === "medecin-espace") {
    content = (
      <>
        <Title
          title="Mon abonnement"
          description="Gérez votre formule et vos paiements."
        />
        <DoctorSubscriptionPanel />
      </>
    );
  } else if (page === "avis" && section === "medecin-espace") {
    content = (
      <>
        <Title
          title="Avis patients"
          description="Les retours de vos patients."
        />
        <DoctorReviewsPanel />
      </>
    );
  } else if (page === "statistiques" && section === "admin") {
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
              overviewStats?.totalDoctors ?? 0,
              Stethoscope,
              `${overviewStats?.activeDoctors ?? 0} actifs`,
            ],
            [
              "Patients",
              overviewStats?.totalPatients ?? 0,
              UsersRound,
              "Patients inscrits",
            ],
            [
              "Rendez-vous",
              overviewStats?.totalAppointments ?? 0,
              CalendarDays,
              `${overviewStats?.completedAppointments ?? 0} terminés`,
            ],
            [
              "Revenus",
              `${Number(overviewStats?.totalRevenue ?? 0).toLocaleString("fr-FR")} DA`,
              CreditCard,
              `${overviewStats?.activeSubscriptions ?? 0} abonnements actifs`,
            ],
          ]}
        />
        <Chart data={chartData} bar />
      </>
    );
  } else if (
    section === "admin" &&
    [
      "medecins",
      "patients",
      "rendez-vous",
      "specialites",
      "plans",
      "abonnements",
      "paiements",
    ].includes(page)
  ) {
    content = (
      <>
        <Title
          title={item?.[1]}
          description="Consultez et gérez les données de la plateforme."
        />
        <AdminListPanel type={page} />
      </>
    );
  } else {
    content = (
      <div className="empty-state">
        <h2>Page introuvable</h2>
        <Link to={c.base}>Retour au tableau de bord</Link>
      </div>
    );
  }

  return (
    <main className="dashboard">
      <div className="dashboard-inner">
        <aside className="dashboard-sidebar">
          <span className="sidebar-label">{c.name}</span>
          <div className="sidebar-user">
            <span>{initials}</span>
            <div>
              <b>
                {section === "medecin-espace"
                  ? `Dr ${user.firstName} ${user.lastName}`
                  : `${user.firstName} ${user.lastName}`}
              </b>
              <small>{user.email}</small>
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
            type="button"
            className="sidebar-logout"
            onClick={async () => {
              await logout();
              navigate("/");
            }}
          >
            <LogOut size={18} /> Déconnexion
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
