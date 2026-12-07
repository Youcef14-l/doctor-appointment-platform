import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import {
  Menu,
  X,
  ChevronDown,
  ArrowUpRight,
  LayoutDashboard,
  UserRound,
  LogOut,
} from "lucide-react";
import { useApp } from "@/src/context/app-context";

const NAV_ITEMS = [
  { to: "/search", label: "Trouver un médecin" },
  { to: "/register/medecin", label: "Je suis médecin" },
  { to: "/tarifs", label: "Nos tarifs" },
];

const SPACES = {
  patient: { home: "/compte", profile: "/compte/profil", label: "Patient" },
  medecin: {
    home: "/medecin-espace",
    profile: "/medecin-espace/profil",
    label: "Médecin",
  },
  admin: { home: "/admin", profile: "/admin/parametres", label: "Administrateur" },
};

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="MaSanté, accueil">
      <span className="logo-text">
        Ma<span className="logo-blue">Santé</span>
        <small>VOTRE SANTÉ, SIMPLEMENT</small>
      </span>
    </Link>
  );
}

export function Header() {
  const { uiRole, user, logout } = useApp();
  const [menu, setMenu] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const userRef = useRef(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const space = uiRole ? SPACES[uiRole] : null;

  useEffect(() => {
    setMenu(false);
    setUserOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onClick = (e) => {
      if (userRef.current && !userRef.current.contains(e.target)) {
        setUserOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setUserOpen(false);
        setMenu(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const handleLogout = async () => {
    setUserOpen(false);
    await logout();
    navigate("/");
  };

  return (
    <header className="site-header">
      <div className="container nav">
        <Logo />

        <nav
          id="main-nav"
          className={menu ? "nav-links open" : "nav-links"}
          aria-label="Navigation principale"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? "active" : undefined)}
            >
              {item.label}
            </NavLink>
          ))}

          {!uiRole && (
            <div className="nav-mobile-actions">
              <Link className="button button-outline" to="/login">
                Connexion
              </Link>
              <Link className="button button-primary" to="/register">
                S’inscrire <ArrowUpRight size={15} />
              </Link>
            </div>
          )}
        </nav>

        <div className="nav-actions">
          {space ? (
            <div className="user-menu" ref={userRef}>
              <button
                type="button"
                className="user-trigger"
                aria-haspopup="menu"
                aria-expanded={userOpen}
                onClick={() => setUserOpen(!userOpen)}
              >
                <span className="user-avatar">
                  <UserRound size={16} />
                </span>
                <span className="user-trigger-text">
                  {user?.firstName ? `${user.firstName} ${user.lastName}` : "Mon espace"}
                  <small>{space.label}</small>
                </span>
                <ChevronDown
                  size={15}
                  className={userOpen ? "chevron open" : "chevron"}
                />
              </button>
              {userOpen && (
                <div className="user-dropdown" role="menu">
                  <Link to={space.home} role="menuitem">
                    <LayoutDashboard size={16} /> Tableau de bord
                  </Link>
                  <Link to={space.profile} role="menuitem">
                    <UserRound size={16} /> Mon profil
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    className="logout"
                    onClick={handleLogout}
                  >
                    <LogOut size={16} /> Déconnexion
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="auth-actions">
              <Link className="login-link" to="/login">
                Connexion
              </Link>
              <Link
                className="button button-primary button-small"
                to="/register"
              >
                S’inscrire <ArrowUpRight size={15} />
              </Link>
            </div>
          )}

          <button
            className="mobile-menu"
            aria-label={menu ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={menu}
            aria-controls="main-nav"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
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
            <Link to="/register/medecin">Rejoindre MaSanté</Link>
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
          <span>© 2026 MaSanté. Tous droits réservés.</span>
          <div>
            <Link to="/conditions">Conditions d’utilisation</Link>
            <Link to="/confidentialite">Confidentialité</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
