import { Link } from "react-router-dom";
import { useState } from "react";
import { HeartPulse, Menu, X, ChevronDown, ArrowUpRight } from "lucide-react";
import { useDemo } from "@/src/context/demo-context";
export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="RDVMed, accueil">
      <span className="logo-mark">
        <HeartPulse size={22} />
      </span>
      <span>
        RDV<span className="logo-blue">Med</span>
        <small>VOTRE SANTÉ, SIMPLEMENT</small>
      </span>
    </Link>
  );
}
export function Header() {
  const { role, setRole } = useDemo();
  const [menu, setMenu] = useState(false);
  return (
    <header className="site-header">
      <div className="container nav">
        <Logo />
        <nav
          className={menu ? "nav-links open" : "nav-links"}
          aria-label="Navigation principale"
        >
          <Link to="/search" onClick={() => setMenu(false)}>
            Trouver un médecin
          </Link>
          <Link to="/register/medecin" onClick={() => setMenu(false)}>
            Espace médecin
          </Link>
          <Link to="/tarifs" onClick={() => setMenu(false)}>
            Tarifs
          </Link>
        </nav>
        <div className="nav-actions">
          {role ? (
            <details className="user-menu">
              <summary>
                Mon espace <ChevronDown size={15} />
              </summary>
              <div>
                <Link
                  to={
                    role === "patient"
                      ? "/compte"
                      : role === "medecin"
                        ? "/medecin-espace"
                        : "/admin"
                  }
                >
                  Tableau de bord
                </Link>
                <Link
                  to={
                    role === "patient"
                      ? "/compte/profil"
                      : role === "medecin"
                        ? "/medecin-espace/profil"
                        : "/admin/parametres"
                  }
                >
                  Mon profil
                </Link>
                <button onClick={() => setRole(null)}>Déconnexion</button>
              </div>
            </details>
          ) : (
            <>
              <Link className="login-link" to="/login">
                Connexion
              </Link>
              <Link
                className="button button-primary button-small"
                to="/register"
              >
                S’inscrire <ArrowUpRight size={15} />
              </Link>
            </>
          )}
        </div>
        <button
          className="mobile-menu"
          aria-label={menu ? "Fermer le menu" : "Ouvrir le menu"}
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo />
            <p>
              La santé commence par une rencontre.
              <br />
              Trouvez le bon médecin, tout simplement.
            </p>
          </div>
          <div>
            <strong>Découvrir</strong>
            <Link to="/search">Trouver un médecin</Link>
            <Link to="/a-propos">À propos</Link>
            <Link to="/faq">Questions fréquentes</Link>
          </div>
          <div>
            <strong>Pour les médecins</strong>
            <Link to="/register/medecin">Rejoindre RDVMed</Link>
            <Link to="/tarifs">Nos tarifs</Link>
            <Link to="/login">Espace médecin</Link>
          </div>
          <div>
            <strong>Besoin d’aide ?</strong>
            <Link to="/contact">Nous contacter</Link>
            <a href="mailto:contact@rdvmed.dz">contact@rdvmed.dz</a>
            <span>Alger, Algérie</span>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 RDVMed. Tous droits réservés.</span>
          <div>
            <Link to="/conditions">Conditions d’utilisation</Link>
            <Link to="/confidentialite">Confidentialité</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
