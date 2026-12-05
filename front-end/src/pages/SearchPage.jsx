import { Link, useSearchParams } from "react-router-dom";
import { useMemo, useState } from "react";
import {
  MapPin,
  Search,
  ChevronRight,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useDemo } from "../context/demo-context";
import { DoctorCard } from "@/components/doctor/doctor-card";
import { villes } from "../data/mock";

// Returns the list item that matches the value (case-insensitive), or ""
const findIn = (list, value) =>
  list.find((x) => x.toLowerCase() === value.toLowerCase()) || "";

// Edit the search page content and behavior here.
export function SearchPage() {
  const [params] = useSearchParams();
  const { doctors, specialites } = useDemo();

  // A value coming from the home page goes into the select if it matches an
  // option, otherwise into the free-text search (doctor name, etc.)
  const initialSpec = params.get("specialite") || "";
  const initialCity = params.get("ville") || "";
  const specMatch = findIn(specialites, initialSpec);
  const cityMatch = findIn(villes, initialCity);

  const [query, setQuery] = useState(specMatch ? "" : initialSpec);
  const [specialty, setSpecialty] = useState(specMatch);
  const [cityText, setCityText] = useState(cityMatch ? "" : initialCity);
  const [city, setCity] = useState(cityMatch);
  const [sort, setSort] = useState("note");
  const [sex, setSex] = useState("");
  const [price, setPrice] = useState("");
  const [language, setLanguage] = useState("");
  const [date, setDate] = useState(params.get("date") || "");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const ct = cityText.trim().toLowerCase();
    return doctors
      .filter(
        (d) =>
          d.statutCompte === "ACTIF" &&
          (!q ||
            `${d.specialite} ${d.prenom} ${d.nom}`.toLowerCase().includes(q)) &&
          (!specialty ||
            d.specialite.toLowerCase().includes(specialty.toLowerCase())) &&
          (!ct || d.ville.toLowerCase().includes(ct)) &&
          (!city || d.ville.toLowerCase().includes(city.toLowerCase())) &&
          (!sex || d.sexe === sex) &&
          (!price || d.tarifConsultation <= Number(price)) &&
          (!language || d.langues.includes(language)),
      )
      .sort((a, b) =>
        sort === "prix"
          ? a.tarifConsultation - b.tarifConsultation
          : sort === "nom"
            ? a.nom.localeCompare(b.nom)
            : b.note - a.note,
      );
  }, [doctors, query, specialty, cityText, city, sort, sex, price, language]);

  // Active filters shown as removable chips
  const active = [
    query && { label: `« ${query} »`, clear: () => setQuery("") },
    specialty && { label: specialty, clear: () => setSpecialty("") },
    cityText && { label: cityText, clear: () => setCityText("") },
    city && { label: city, clear: () => setCity("") },
    sex && { label: sex, clear: () => setSex("") },
    language && { label: language, clear: () => setLanguage("") },
    price && {
      label: `≤ ${Number(price).toLocaleString("fr-FR")} DA`,
      clear: () => setPrice(""),
    },
    date && { label: date, clear: () => setDate("") },
  ].filter(Boolean);

  const resetAll = () => {
    setQuery("");
    setSpecialty("");
    setCityText("");
    setCity("");
    setSex("");
    setPrice("");
    setDate("");
    setLanguage("");
  };

  return (
    <main className="page-bg">
      <div className="container inner-page">
        <div className="breadcrumbs">
          <Link to="/">Accueil</Link>
          <ChevronRight size={14} /> Trouver un médecin
        </div>
        <div className="page-title">
          <span className="eyebrow">PRENEZ SOIN DE VOUS</span>
          <h1>Trouvez le médecin qu’il vous faut</h1>
          <p>Des professionnels de santé à votre écoute, près de chez vous.</p>
        </div>

        <form
          className="search-inline"
          onSubmit={(e) => {
            e.preventDefault();
            document
              .getElementById("results")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        >
          <label className="search-field">
            <Search size={19} />
            <input
              aria-label="Spécialité ou médecin"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nom du médecin ou spécialité"
            />
          </label>
          <label className="search-field">
            <MapPin size={19} />
            <input
              aria-label="Ville"
              value={cityText}
              onChange={(e) => setCityText(e.target.value)}
              placeholder="Ville ou wilaya"
            />
          </label>
          <button className="button button-primary" type="submit">
            <Search size={17} /> Rechercher
          </button>
        </form>

        <button
          type="button"
          className="filter-toggle button button-outline"
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          <SlidersHorizontal size={16} /> Filtres
          {active.length > 0 && (
            <span className="filter-count">{active.length}</span>
          )}
        </button>

        <div className="search-layout">
          <aside className={`filter-panel ${filtersOpen ? "open" : ""}`}>
            <div className="filter-heading">
              <b>
                Filtres
                {active.length > 0 && (
                  <span className="filter-count">{active.length}</span>
                )}
              </b>
              <button type="button" onClick={resetAll} disabled={!active.length}>
                Réinitialiser
              </button>
            </div>
            <label>
              Spécialité
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
              >
                <option value="">Toutes les spécialités</option>
                {specialites.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Ville
              <select value={city} onChange={(e) => setCity(e.target.value)}>
                <option value="">Toutes les villes</option>
                {villes.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Date souhaitée
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <label>
              Genre
              <select value={sex} onChange={(e) => setSex(e.target.value)}>
                <option value="">Tous</option>
                <option>Femme</option>
                <option>Homme</option>
              </select>
            </label>
            <label>
              Langue
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="">Toutes les langues</option>
                <option>Français</option>
                <option>Arabe</option>
              </select>
            </label>
            <label>
              Tarif maximum
              <select value={price} onChange={(e) => setPrice(e.target.value)}>
                <option value="">Tous les tarifs</option>
                <option value="2500">2 500 DA</option>
                <option value="3500">3 500 DA</option>
              </select>
            </label>
          </aside>

          <section id="results" className="results-section">
            <div className="results-heading">
              <div>
                <h2>
                  {list.length} médecin{list.length !== 1 ? "s" : ""} trouvé
                  {list.length !== 1 ? "s" : ""}
                </h2>
                <p>Des professionnels à votre écoute</p>
              </div>
              <label>
                Trier par
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="note">Les mieux notés</option>
                  <option value="prix">Prix croissant</option>
                  <option value="nom">Nom</option>
                </select>
              </label>
            </div>

            {active.length > 0 && (
              <div className="active-filters">
                {active.map((f) => (
                  <button
                    type="button"
                    className="chip"
                    key={f.label}
                    onClick={f.clear}
                    aria-label={`Retirer le filtre ${f.label}`}
                  >
                    {f.label} <X size={13} />
                  </button>
                ))}
                <button type="button" className="chip-clear" onClick={resetAll}>
                  Tout effacer
                </button>
              </div>
            )}

            {list.length ? (
              <div className="results-grid">
                {list.map((d, i) => (
                  <div
                    className="fade-up"
                    style={{ "--d": `${Math.min(i, 8) * 50}ms` }}
                    key={d.id}
                  >
                    <DoctorCard doctor={d} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state surface">
                <span className="empty-icon">
                  <Search size={26} />
                </span>
                <h3>Aucun médecin trouvé</h3>
                <p>Essayez de modifier vos filtres ou votre recherche.</p>
                <button
                  type="button"
                  className="button button-outline"
                  onClick={resetAll}
                >
                  Effacer les filtres
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}