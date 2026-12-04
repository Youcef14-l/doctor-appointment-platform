import { Link, useSearchParams } from "react-router-dom";
import { useMemo, useState } from "react";
import { MapPin, Search, ChevronRight } from "lucide-react";
import { useDemo } from "../context/demo-context";
import { DoctorCard } from "@/components/doctor/doctor-card";
import { villes } from "../data/mock";

// Edit the search page content and behavior here.
export function SearchPage() {
  const [params] = useSearchParams();
  const { doctors, specialites } = useDemo();
  const [specialty, setSpecialty] = useState(params.get("specialite") || "");
  const [city, setCity] = useState(params.get("ville") || "");
  const [sort, setSort] = useState("note");
  const [sex, setSex] = useState("");
  const [price, setPrice] = useState("");
  const [language, setLanguage] = useState("");
  const [date, setDate] = useState(params.get("date") || "");
  const list = useMemo(
    () =>
      doctors
        .filter(
          (d) =>
            d.statutCompte === "ACTIF" &&
            (!specialty ||
              `${d.specialite} ${d.prenom} ${d.nom}`
                .toLowerCase()
                .includes(specialty.toLowerCase())) &&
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
        ),
    [doctors, specialty, city, sort, sex, price, language],
  );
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
        <div className="search-inline">
          <Search size={19} />
          <input
            aria-label="Spécialité ou médecin"
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            placeholder="Spécialité ou médecin"
          />
          <MapPin size={19} />
          <input
            aria-label="Ville"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Ville ou wilaya"
          />
          <button className="button button-primary" onClick={() => {}}>
            Rechercher
          </button>
        </div>
        <div className="search-layout">
          <aside className="filter-panel">
            <div className="filter-heading">
              <b>Filtres</b>
              <button
                onClick={() => {
                  setSpecialty("");
                  setCity("");
                  setSex("");
                  setPrice("");
                  setDate("");
                  setLanguage("");
                }}
              >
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
          <section>
            <div className="results-heading">
              <div>
                <h2>
                  {list.length} médecin{list.length !== 1 ? "s" : ""} trouvé
                  {list.length !== 1 ? "s" : ""}
                </h2>
                <p>Des professionnels à votre écoute</p>
              </div>
              <label>
                Trier par{" "}
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="note">Les mieux notés</option>
                  <option value="prix">Prix croissant</option>
                  <option value="nom">Nom</option>
                </select>
              </label>
            </div>
            {list.length ? (
              <div className="results-grid">
                {list.map((d) => (
                  <DoctorCard key={d.id} doctor={d} />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <Search />
                <h3>Aucun médecin trouvé</h3>
                <p>Essayez de modifier vos filtres ou votre recherche.</p>
                <button
                  className="button button-outline"
                  onClick={() => {
                    setSpecialty("");
                    setCity("");
                    setSex("");
                    setPrice("");
                    setLanguage("");
                  }}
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
