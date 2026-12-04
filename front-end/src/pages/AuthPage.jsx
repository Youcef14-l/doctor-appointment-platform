import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useDemo } from "../context/demo-context";

// Edit the auth page content and behavior here.
export function AuthPage({ kind, role: chosenRole }) {
  const navigate = useNavigate();
  const { setRole, notify } = useDemo();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();
  const [show, setShow] = useState(false);
  const role = chosenRole || "patient";
  const destination =
    role === "medecin"
      ? "/medecin-espace"
      : role === "admin"
        ? "/admin"
        : "/compte";
  const login = kind === "login";
  return (
    <main className="auth-bg">
      <div className="auth-card">
        <Link className="back-link" to="/">
          <ArrowLeft size={16} /> Retour à l’accueil
        </Link>
        <span className="eyebrow">BIENVENUE SUR RDVMED</span>
        <h1>
          {login
            ? "Accédez à votre espace"
            : role === "medecin"
              ? "Rejoignez RDVMed"
              : "Créez votre compte patient"}
        </h1>
        <p>
          {login
            ? "Choisissez un espace pour explorer la démonstration."
            : "Rejoignez notre communauté et simplifiez votre parcours de santé."}
        </p>
        <div className="notice">
          Démonstration uniquement : aucune authentification ni protection des
          données n’est active.
        </div>
        {login ? (
          <div className="demo-roles">
            {[
              ["patient", "Espace patient", "Gérez vos rendez-vous"],
              ["medecin", "Espace médecin", "Organisez votre activité"],
              ["admin", "Espace administrateur", "Découvrez la plateforme"],
            ].map(([r, title, desc]) => (
              <button
                key={r}
                onClick={() => {
                  setRole(r);
                  notify("Espace de démonstration activé");
                  navigate(
                    r === "patient"
                      ? "/compte"
                      : r === "medecin"
                        ? "/medecin-espace"
                        : "/admin",
                  );
                }}
              >
                <span>
                  <b>{title}</b>
                  <small>{desc}</small>
                </span>
                <ArrowRight size={17} />
              </button>
            ))}
          </div>
        ) : (
          <form
            onSubmit={handleSubmit(() => {
              setRole(role);
              notify("Espace de démonstration activé");
              navigate(destination);
            })}
            className="form-stack"
          >
            <div className="form-two">
              <label className="field">
                Prénom
                <input
                  {...register("prenom", { required: true })}
                  placeholder="Votre prénom"
                />
                {errors.prenom && <small>Ce champ est requis.</small>}
              </label>
              <label className="field">
                Nom
                <input
                  {...register("nom", { required: true })}
                  placeholder="Votre nom"
                />
                {errors.nom && <small>Ce champ est requis.</small>}
              </label>
            </div>
            <label className="field">
              Adresse e-mail
              <input
                type="email"
                {...register("email", { required: true })}
                placeholder="vous@exemple.dz"
              />
              {errors.email && <small>Ce champ est requis.</small>}
            </label>
            <label className="field">
              Téléphone
              <input
                type="tel"
                {...register("telephone", { required: true })}
                placeholder="0550 00 00 00"
              />
            </label>
            {role === "medecin" && (
              <>
                <label className="field">
                  Spécialité
                  <input
                    {...register("specialite", { required: true })}
                    placeholder="Votre spécialité"
                  />
                </label>
                <label className="field">
                  Numéro de licence
                  <input
                    {...register("licence", { required: true })}
                    placeholder="Votre numéro de licence"
                  />
                </label>
              </>
            )}
            <label className="field">
              Mot de passe
              <input
                type={show ? "text" : "password"}
                {...register("password", { required: true, minLength: 8 })}
                placeholder="8 caractères minimum"
              />
              {errors.password && (
                <small>Utilisez au moins 8 caractères.</small>
              )}
            </label>
            <label className="check-line">
              <input
                type="checkbox"
                onChange={(e) => setShow(e.target.checked)}
              />{" "}
              Afficher le mot de passe
            </label>
            <label className="check-line">
              <input
                type="checkbox"
                {...register("terms", { required: true })}
              />{" "}
              J’accepte les conditions d’utilisation
            </label>
            {errors.terms && <small>Veuillez accepter les conditions.</small>}
            <button className="button button-primary full">
              Créer mon compte de démonstration
            </button>
          </form>
        )}
        <p className="auth-bottom">
          {login ? "Nouveau sur RDVMed ?" : "Vous avez déjà un compte ?"}{" "}
          <Link to={login ? "/register" : "/login"}>
            {login ? "Créer un compte" : "Se connecter"}
          </Link>
        </p>
        {!login && (
          <p className="auth-bottom">
            <Link to={role === "patient" ? "/register/medecin" : "/register"}>
              {role === "patient"
                ? "Vous êtes médecin ? Rejoignez-nous"
                : "Vous êtes patient ? Inscrivez-vous"}
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
