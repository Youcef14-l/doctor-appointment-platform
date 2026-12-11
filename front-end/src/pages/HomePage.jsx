import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  Search,
  MapPin,
  CalendarDays,
  ArrowRight,
  HeartPulse,
  Stethoscope,
  Baby,
  Eye,
  Sparkles,
  Activity,
  ShieldCheck,
  BadgeCheck,
  Quote,
  Plus,
  UsersRound,
} from "lucide-react";
import { fr } from "../data/fr";
import { DoctorAvatar } from "@/components/doctor/doctor-avatar";
import { useApp } from "../context/app-context";
import { DoctorCard } from "@/components/doctor/doctor-card";
import { doctorsApi } from "../services/doctorsApi";
import { appointmentsApi } from "../services/appointmentsApi";
import { mapDoctorToUi } from "../utils/mappers";

const icons = [HeartPulse, Stethoscope, Activity, Eye, Baby, Sparkles];
const delay = (i, step = 80) => ({ "--d": `${i * step}ms` });

function useReveal(deps = []) {
  useEffect(() => {
    const els = document.querySelectorAll(".reveal:not(.is-visible)");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -50px 0px" },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export function SearchForm({ initial = {} }) {
  const navigate = useNavigate();
  const { specialties, cities } = useApp();
  const [specialite, setSpecialite] = useState(initial.specialite || "");
  const [ville, setVille] = useState(initial.ville || "");
  const [date, setDate] = useState(initial.date || "");

  return (
    <form
      className="search-box"
      onSubmit={(e) => {
        e.preventDefault();
        const p = new URLSearchParams();
        if (specialite) p.set("specialite", specialite);
        if (ville) p.set("ville", ville);
        if (date) p.set("date", date);
        navigate(`/search?${p}`);
      }}
    >
      <label>
        <span>SPÉCIALITÉ OU MÉDECIN</span>
        <div>
          <Search size={20} />
          <input
            list="specialites"
            value={specialite}
            onChange={(e) => setSpecialite(e.target.value)}
            placeholder="Ex. Cardiologue, Dr Benali"
          />
        </div>
      </label>
      <label>
        <span>VILLE OU WILAYA</span>
        <div>
          <MapPin size={20} />
          <input
            list="villes"
            value={ville}
            onChange={(e) => setVille(e.target.value)}
            placeholder="Ex. Alger"
          />
        </div>
      </label>
      <label className="date-field">
        <span>
          DATE <em>(FACULTATIF)</em>
        </span>
        <div>
          <CalendarDays size={20} />
          <input
            type="date"
            aria-label="Date facultative"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </label>
      <button className="button button-primary search-button" type="submit">
        <Search size={19} /> Rechercher
      </button>
      <datalist id="specialites">
        {specialties.map((s) => (
          <option key={s.id} value={s.name} />
        ))}
      </datalist>
      <datalist id="villes">
        {cities.map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
    </form>
  );
}

function Heading({ eyebrow, title, description, link, href }) {
  return (
    <div className="section-heading reveal">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {link && (
        <Link className="text-link" to={href}>
          {link} <ArrowRight size={17} />
        </Link>
      )}
    </div>
  );
}

export function HomePage() {
  const { specialties, cities } = useApp();
  const [doctors, setDoctors] = useState([]);
  const [highlights, setHighlights] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [docRes, revRes] = await Promise.all([
          doctorsApi.search({ limit: 4, sort: "rating" }),
          appointmentsApi.getEvaluationHighlights(),
        ]);
        if (!active) return;
        setDoctors((docRes.data || []).map(mapDoctorToUi));
        setHighlights(revRes.data || []);
      } catch {
        // Keep empty gracefully if API offline
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  useReveal([doctors, specialties, highlights]);

  const specialtyNames = specialties.map((s) => s.name);

  return (
    <main>
      <section className="hero">
        <div className="hero-image" />
        <div className="container hero-content">
          <div className="hero-copy">
            <div className="hero-pill fade-up" style={delay(0, 100)}>
              <span /> LA SANTÉ PLUS PROCHE DE VOUS
            </div>
            <h1 className="fade-up" style={delay(1, 100)}>
              Trouvez le bon médecin,
              <br />
              <span>prenez soin de vous.</span>
            </h1>
            <p className="fade-up" style={delay(2, 100)}>
              {fr.heroDescription}
            </p>
            <div className="hero-proof fade-up" style={delay(3, 100)}>
              <div className="mini-avatars">
                {doctors.slice(0, 3).map((d) => (
                  <DoctorAvatar
                    key={d.id}
                    src={d.photo}
                    firstName={d.prenom}
                    lastName={d.nom}
                    decorative
                    className="mini-avatar-item"
                  />
                ))}
              </div>
              <span>
                <b>Des médecins de confiance</b>
                <br />à vos côtés partout en Algérie
              </span>
            </div>
          </div>
          <div className="hero-search fade-up" style={delay(4, 100)}>
            <SearchForm />
          </div>
        </div>
      </section>

      <div className="trust-strip">
        <div className="container popular reveal">
          <span>Recherches populaires :</span>
          {(specialtyNames.length
            ? specialtyNames.slice(0, 4)
            : ["Généraliste", "Cardiologie", "Pédiatrie", "Dermatologie"]
          ).map((s) => (
            <Link to={`/search?specialite=${encodeURIComponent(s)}`} key={s}>
              {s}
            </Link>
          ))}
        </div>
        <div className="container trust-inner">
          {[
            [ShieldCheck, "Praticiens vérifiés", "Pour votre tranquillité"],
            [CalendarDays, "Rendez-vous en ligne", "Simple et rapide, 24h/24"],
            [HeartPulse, "100% gratuit pour les patients", "Votre santé avant tout"],
            [MapPin, "Partout en Algérie", "Au plus près de chez vous"],
          ].map(([Icon, title, sub], i) => (
            <div className="reveal" style={delay(i)} key={title}>
              <Icon />
              <span>
                <b>{title}</b>
                <small>{sub}</small>
              </span>
            </div>
          ))}
        </div>
      </div>

      <section className="section container">
        <Heading
          eyebrow="PRENEZ SOIN DE VOUS"
          title="De quoi avez-vous besoin ?"
          description="Explorez nos spécialités et trouvez le praticien qui vous correspond."
          link="Toutes les spécialités"
          href="/search"
        />
        <div className="specialty-grid">
          {specialties.map((s, i) => {
            const Icon = icons[i % icons.length];
            return (
              <Link
                to={`/search?specialite=${encodeURIComponent(s.name)}`}
                className="specialty-card reveal"
                style={delay(i % 3, 90)}
                key={s.id}
              >
                <span className="specialty-icon">
                  <Icon size={25} />
                </span>
                <span>
                  <b>{s.name}</b>
                  <small>Voir les praticiens</small>
                </span>
                <ArrowRight className="specialty-arrow" size={18} />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="section section-tinted">
        <div className="container">
          <Heading
            eyebrow="DES PROFESSIONNELS À VOTRE ÉCOUTE"
            title="Des médecins près de chez vous"
            description="Des praticiens sélectionnés pour prendre soin de vous et de vos proches."
            link="Voir tous les médecins"
            href="/search"
          />
          {loading ? (
            <p className="muted">Chargement des praticiens...</p>
          ) : (
            <div className="doctor-grid">
              {doctors.map((d, i) => (
                <div className="reveal" style={delay(i, 90)} key={d.id}>
                  <DoctorCard doctor={d} />
                </div>
              ))}
            </div>
          )}
          <div className="center mobile-only">
            <Link className="button button-outline" to="/search">
              Voir tous les médecins <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section container">
        <Heading
          eyebrow="SIMPLE COMME BONJOUR"
          title="Votre rendez-vous en 3 étapes"
          description="Moins de temps à chercher, plus de temps pour vous."
        />
        <div className="steps">
          {[
            [
              Search,
              "Trouvez votre médecin",
              "Recherchez par spécialité, nom ou ville et découvrez les praticiens près de chez vous.",
            ],
            [
              CalendarDays,
              "Choisissez un créneau",
              "Consultez les disponibilités et choisissez le moment qui vous convient.",
            ],
            [
              BadgeCheck,
              "Confirmez votre rendez-vous",
              "Réservez en quelques clics et retrouvez toutes les informations dans votre espace.",
            ],
          ].map(([Icon, title, text], i) => (
            <div className="reveal" style={delay(i, 120)} key={title}>
              <span>
                <Icon />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      {highlights.length > 0 && (
        <section className="section section-tinted">
          <div className="container">
            <Heading
              eyebrow="ILS NOUS FONT CONFIANCE"
              title="Vos expériences comptent"
              description="Parce que la confiance est au cœur de chaque consultation."
            />
            <div className="review-grid">
              {highlights.slice(0, 3).map((r, i) => (
                <div
                  className="review-card reveal"
                  style={delay(i, 100)}
                  key={r.id}
                >
                  <div className="review-top">
                    <span className="review-stars">{"★".repeat(r.rating)}</span>
                    <Quote size={25} />
                  </div>
                  <p>« {r.comment} »</p>
                  <div className="review-author">
                    <span>{r.authorName?.[0] || "P"}</span>
                    <div>
                      <b>{r.authorName}</b>
                      <small>Patient vérifié</small>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section container">
        <div className="doctor-banner reveal reveal-scale">
          <div>
            <span className="eyebrow">VOUS ÊTES PROFESSIONNEL DE SANTÉ ?</span>
            <h2>
              Votre expertise mérite
              <br />
              d’être trouvée.
            </h2>
            <p>
              Rejoignez MaSanté et simplifiez la gestion de vos rendez-vous tout
              en restant proche de vos patients.
            </p>
            <Link to="/register/medecin" className="button button-light">
              Ajouter mon cabinet <ArrowRight size={17} />
            </Link>
          </div>
          <div className="banner-detail">
            <span>
              <UsersRound size={28} />
            </span>
            <b>Plus proche de vos patients.</b>
            <p>
              Développez votre visibilité et concentrez-vous sur l’essentiel :
              vos patients.
            </p>
            <Link to="/tarifs">
              Découvrir nos offres <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section container cities-section">
        <Heading
          eyebrow="PROCHE DE VOUS"
          title="Trouvez un médecin dans votre ville"
          description="Des professionnels de santé partout en Algérie."
        />
        <div className="city-list">
          {cities.slice(0, 6).map((v, i) => (
            <Link
              key={v}
              to={`/search?ville=${encodeURIComponent(v)}`}
              className="reveal"
              style={delay(i, 60)}
            >
              <MapPin size={18} />
              {v}
              <ArrowRight size={16} />
            </Link>
          ))}
        </div>
      </section>

      <section className="section faq-section">
        <div className="container faq-layout">
          <div className="reveal">
            <span className="eyebrow">ON VOUS RÉPOND</span>
            <h2>
              Des questions ?<br />
              Nous sommes là.
            </h2>
            <p>
              Tout ce qu’il faut savoir pour prendre soin de vous en toute
              sérénité.
            </p>
            <Link to="/faq" className="text-link">
              Toutes les questions <ArrowRight size={16} />
            </Link>
          </div>
          <div>
            {[
              [
                "Comment prendre rendez-vous sur MaSanté ?",
                "Recherchez un médecin, choisissez un créneau disponible et confirmez votre rendez-vous.",
              ],
              [
                "Le service est-il gratuit pour les patients ?",
                "Oui, la recherche et la prise de rendez-vous sont gratuites pour les patients.",
              ],
              [
                "Puis-je modifier ou annuler mon rendez-vous ?",
                "Oui, depuis la rubrique Mes rendez-vous de votre espace patient.",
              ],
            ].map(([q, a], i) => (
              <details className="reveal" style={delay(i, 100)} key={q}>
                <summary>
                  {q}
                  <Plus size={18} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
