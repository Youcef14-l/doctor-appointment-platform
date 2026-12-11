import { Link, useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  MapPin,
  Search,
  ChevronRight,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useApp } from "../context/app-context";
import { DoctorCard } from "@/components/doctor/doctor-card";
import { doctorsApi } from "../services/doctorsApi";
import { mapDoctorToUi } from "../utils/mappers";

const findIn = (list, value) =>
  list.find((x) => x.toLowerCase() === value.toLowerCase()) || "";

export function SearchPage() {
  const [params, setSearchParams] = useSearchParams();
  const { specialties, cities } = useApp();
  const specialtyNames = specialties.map((s) => s.name);

  const initialSpec = params.get("specialite") || "";
  const initialCity = params.get("ville") || "";

  const [query, setQuery] = useState(initialSpec);
  const [specialty, setSpecialty] = useState("");
  const [cityText, setCityText] = useState(initialCity);
  const [city, setCity] = useState("");
  const [sort, setSort] = useState("rating");
  const [minRating, setMinRating] = useState("");
  const [price, setPrice] = useState("");
  const [date, setDate] = useState(params.get("date") || "");
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [list, setList] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Sync select if initial URL parameter matches a catalog entry once loaded
  useEffect(() => {
    if (initialSpec && specialtyNames.length) {
      const m = findIn(specialtyNames, initialSpec);
      if (m) {
        setSpecialty(m);
        setQuery("");
      }
    }
    if (initialCity && cities.length) {
      const m = findIn(cities, initialCity);
      if (m) {
        setCity(m);
        setCityText("");
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specialties.length, cities.length]);

  // Keep URL query parameters synchronized with active search filters
  useEffect(() => {
    const next = new URLSearchParams();
    if (specialty) next.set("specialite", specialty);
    else if (query.trim()) next.set("specialite", query.trim());
    if (city) next.set("ville", city);
    else if (cityText.trim()) next.set("ville", cityText.trim());
    if (date) next.set("date", date);
    setSearchParams(next, { replace: true });
  }, [query, specialty, cityText, city, date, setSearchParams]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const res = await doctorsApi.search({
          q: query.trim() || undefined,
          specialty: specialty || undefined,
          city: (city || cityText).trim() || undefined,
          date: date || undefined,
          maxFee: price || undefined,
          minRating: minRating || undefined,
          sort,
          page,
          limit: 9,
        });
        if (!active) return;
        setList((res.data || []).map(mapDoctorToUi));
        setMeta(res.meta || { total: (res.data || []).length, page: 1, totalPages: 1 });
      } catch (err) {
        if (!active) return;
        setError(err.message || "Erreur lors de la recherche.");
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, specialty, cityText, city, date, price, minRating, sort, page]);

  const active = [
    query && { label: `« ${query} »`, clear: () => { setQuery(""); setPage(1); } },
    specialty && { label: specialty, clear: () => { setSpecialty(""); setPage(1); } },
    cityText && { label: cityText, clear: () => { setCityText(""); setPage(1); } },
    city && { label: city, clear: () => { setCity(""); setPage(1); } },
    minRating && { label: `Note ≥ ${minRating}`, clear: () => { setMinRating(""); setPage(1); } },
    price && {
      label: `≤ ${Number(price).toLocaleString("fr-FR")} DA`,
      clear: () => { setPrice(""); setPage(1); },
    },
    date && { label: date, clear: () => { setDate(""); setPage(1); } },
  ].filter(Boolean);

  const resetAll = () => {
    setQuery("");
    setSpecialty("");
    setCityText("");
    setCity("");
    setMinRating("");
    setPrice("");
    setDate("");
    setPage(1);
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
            setPage(1);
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
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Nom du médecin ou spécialité"
            />
          </label>
          <label className="search-field">
            <MapPin size={19} />
            <input
              aria-label="Ville"
              value={cityText}
              onChange={(e) => {
                setCityText(e.target.value);
                setPage(1);
              }}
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
                onChange={(e) => {
                  setSpecialty(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Toutes les spécialités</option>
                {specialtyNames.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Ville
              <select
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Toutes les villes</option>
                {cities.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Date souhaitée
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setPage(1);
                }}
              />
            </label>
            <label>
              Note minimum
              <select
                value={minRating}
                onChange={(e) => {
                  setMinRating(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Toutes les notes</option>
                <option value="4">4 étoiles et plus</option>
                <option value="4.5">4.5 étoiles et plus</option>
              </select>
            </label>
            <label>
              Tarif maximum
              <select
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  setPage(1);
                }}
              >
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
                  {meta.total} médecin{meta.total !== 1 ? "s" : ""} trouvé
                  {meta.total !== 1 ? "s" : ""}
                </h2>
                <p>Des professionnels à votre écoute</p>
              </div>
              <label>
                Trier par
                <select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="rating">Les mieux notés</option>
                  <option value="fee_asc">Prix croissant</option>
                  <option value="fee_desc">Prix décroissant</option>
                  <option value="name">Nom</option>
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

            {error && <div className="notice">{error}</div>}

            {loading ? (
              <div className="surface empty-state">
                <p>Recherche des praticiens en cours...</p>
              </div>
            ) : list.length ? (
              <>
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
                {meta.totalPages > 1 && (
                  <div className="button-row" style={{ marginTop: 24, justifyContent: "center" }}>
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={!meta.hasPrev}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Précédent
                    </button>
                    <span className="muted" style={{ alignSelf: "center" }}>
                      Page {meta.page} / {meta.totalPages}
                    </span>
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={!meta.hasNext}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Suivant
                    </button>
                  </div>
                )}
              </>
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
