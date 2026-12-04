import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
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
  Clock3,
  BadgeCheck,
  Quote,
  ChevronDown,
  Plus,
  UsersRound,
} from "lucide-react";
import { specialites, villes, reviews } from "../data/mock";
import { fr } from "../data/fr";
import { useDemo } from "../context/demo-context";
import { DoctorCard } from "@/components/doctor/doctor-card";
const icons = [HeartPulse, Stethoscope, Activity, Eye, Baby, Sparkles];
export function SearchForm({ initial = {} }) {
  const navigate = useNavigate();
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
        {specialites.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <datalist id="villes">
        {villes.map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
    </form>
  );
}
function Heading({ eyebrow, title, description, link, href }) {
  return (
    <div className="section-heading">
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
// Edit the homepage sections and copy here.
export function HomePage() {
  const { doctors } = useDemo();
  return (
    <main>
      <section className="hero">
        <div className="hero-image" />
        <div className="container hero-content">
          <div className="hero-copy">
            <div className="hero-pill">
              <span /> LA SANTÉ PLUS PROCHE DE VOUS
            </div>
            <h1>
              Trouvez le bon médecin,
              <br />
              <span>prenez soin de vous.</span>
            </h1>
            <p>{fr.heroDescription}</p>
            <div className="hero-proof">
              <div className="mini-avatars">
                <img src={doctors[0].photo} alt="" />
                <img src={doctors[1].photo} alt="" />
                <img src={doctors[2].photo} alt="" />
              </div>
              <span>
                <b>Des médecins de confiance</b>
                <br />à vos côtés partout en Algérie
              </span>
            </div>
          </div>
          <div className="hero-search">
            <SearchForm />
            <div className="popular">
              <span>Recherches populaires :</span>
              {["Généraliste", "Cardiologie", "Pédiatrie", "Dermatologie"].map(
                (s) => (
                  <Link
                    to={`/search?specialite=${encodeURIComponent(s)}`}
                    key={s}
                  >
                    {s}
                  </Link>
                ),
              )}
            </div>
          </div>
        </div>
      </section>
      <div className="trust-strip">
        <div className="container trust-inner">
          <div>
            <ShieldCheck />
            <span>
              <b>Praticiens vérifiés</b>
              <small>Pour votre tranquillité</small>
            </span>
          </div>
          <div>
            <CalendarDays />
            <span>
              <b>Rendez-vous en ligne</b>
              <small>Simple et rapide, 24h/24</small>
            </span>
          </div>
          <div>
            <HeartPulse />
            <span>
              <b>100% gratuit pour les patients</b>
              <small>Votre santé avant tout</small>
            </span>
          </div>
          <div>
            <MapPin />
            <span>
              <b>Partout en Algérie</b>
              <small>Au plus près de chez vous</small>
            </span>
          </div>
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
          {specialites.map((s, i) => {
            const Icon = icons[i];
            return (
              <Link
                to={`/search?specialite=${encodeURIComponent(s)}`}
                className="specialty-card"
                key={s}
              >
                <span className="specialty-icon">
                  <Icon size={25} />
                </span>
                <span>
                  <b>{s}</b>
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
          <div className="doctor-grid">
            {doctors
              .filter((d) => d.statutCompte === "ACTIF")
              .slice(0, 4)
              .map((d) => (
                <DoctorCard doctor={d} key={d.id} />
              ))}
          </div>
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
          <div>
            <span>
              <Search />
            </span>
            <h3>Trouvez votre médecin</h3>
            <p>
              Recherchez par spécialité, nom ou ville et découvrez les
              praticiens près de chez vous.
            </p>
          </div>
          <div>
            <span>
              <CalendarDays />
            </span>
            <h3>Choisissez un créneau</h3>
            <p>
              Consultez les disponibilités et choisissez le moment qui vous
              convient.
            </p>
          </div>
          <div>
            <span>
              <BadgeCheck />
            </span>
            <h3>Confirmez votre rendez-vous</h3>
            <p>
              Réservez en quelques clics et retrouvez toutes les informations
              dans votre espace.
            </p>
          </div>
        </div>
      </section>
      <section className="section section-tinted">
        <div className="container">
          <Heading
            eyebrow="ILS NOUS FONT CONFIANCE"
            title="Vos expériences comptent"
            description="Parce que la confiance est au cœur de chaque consultation."
          />
          <div className="review-grid">
            {reviews.map((r) => (
              <div className="review-card" key={r.id}>
                <div className="review-top">
                  <span className="review-stars">★★★★★</span>
                  <Quote size={25} />
                </div>
                <p>« {r.commentaire} »</p>
                <div className="review-author">
                  <span>{r.nom[0]}</span>
                  <div>
                    <b>{r.nom}</b>
                    <small>Patient vérifié</small>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="section container">
        <div className="doctor-banner">
          <div>
            <span className="eyebrow">VOUS ÊTES PROFESSIONNEL DE SANTÉ ?</span>
            <h2>
              Votre expertise mérite
              <br />
              d’être trouvée.
            </h2>
            <p>
              Rejoignez RDVMed et simplifiez la gestion de vos rendez-vous tout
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
          {villes.slice(0, 6).map((v) => (
            <Link key={v} to={`/search?ville=${v}`}>
              <MapPin size={18} />
              {v}
              <ArrowRight size={16} />
            </Link>
          ))}
        </div>
      </section>
      <section className="section faq-section">
        <div className="container faq-layout">
          <div>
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
                "Comment prendre rendez-vous sur RDVMed ?",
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
            ].map(([q, a]) => (
              <details key={q}>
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
