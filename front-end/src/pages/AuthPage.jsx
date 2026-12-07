import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useApp } from "../context/app-context";

function destinationForRole(role) {
  if (role === "DOCTOR") return "/medecin-espace";
  if (role === "ADMIN") return "/admin";
  return "/compte";
}

export function AuthPage({ kind, role: chosenRole }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirect");
  const {
    login,
    registerPatient,
    registerDoctor,
    specialties,
    notify,
  } = useApp();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm();
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const role = chosenRole || "patient";
  const isLogin = kind === "login";

  const onLoginSubmit = async (values) => {
    if (submitting) return;
    setSubmitting(true);
    setServerError("");
    try {
      const loggedUser = await login({
        email: values.email,
        password: values.password,
      });
      notify(`Bienvenue, ${loggedUser.firstName}`);
      navigate(redirectTo || destinationForRole(loggedUser.role));
    } catch (err) {
      setServerError(err.message || "Identifiants invalides.");
    } finally {
      setSubmitting(false);
    }
  };

  const onRegisterSubmit = async (values) => {
    if (submitting) return;
    setSubmitting(true);
    setServerError("");
    try {
      let createdUser;
      if (role === "medecin") {
        createdUser = await registerDoctor({
          firstName: values.prenom,
          lastName: values.nom,
          email: values.email,
          phone: values.telephone,
          password: values.password,
          specialtyId: values.specialtyId,
          licenseNumber: values.licence,
          consultationFee: Number(values.tarif || 2000),
          cabinet: values.ville
            ? {
                name: values.cabinetNom || `Cabinet Dr ${values.nom}`,
                address: values.adresseCabinet || "Adresse à compléter",
                city: values.ville,
              }
            : undefined,
        });
        notify("Compte médecin créé. En attente de validation par un administrateur.");
      } else {
        createdUser = await registerPatient({
          firstName: values.prenom,
          lastName: values.nom,
          email: values.email,
          phone: values.telephone,
          password: values.password,
        });
        notify("Votre compte patient est prêt !");
      }
      navigate(redirectTo || destinationForRole(createdUser.role));
    } catch (err) {
      setServerError(err.message || "Impossible de créer le compte.");
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email, password) => {
    setValue("email", email);
    setValue("password", password);
  };

  return (
    <main className="auth-bg">
      <div className="auth-card">
        <Link className="back-link" to="/">
          <ArrowLeft size={16} /> Retour à l’accueil
        </Link>
        <span className="eyebrow">BIENVENUE SUR MASANTÉ</span>
        <h1>
          {isLogin
            ? "Accédez à votre espace"
            : role === "medecin"
              ? "Rejoignez MaSanté"
              : "Créez votre compte patient"}
        </h1>
        <p>
          {isLogin
            ? "Connectez-vous avec votre adresse e-mail et votre mot de passe."
            : "Rejoignez notre communauté et simplifiez votre parcours de santé."}
        </p>

        {serverError && <div className="notice">{serverError}</div>}

        {isLogin ? (
          <>
            <form onSubmit={handleSubmit(onLoginSubmit)} className="form-stack">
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
                Mot de passe
                <input
                  type={show ? "text" : "password"}
                  {...register("password", { required: true })}
                  placeholder="Votre mot de passe"
                />
                {errors.password && <small>Ce champ est requis.</small>}
              </label>
              <label className="check-line">
                <input
                  type="checkbox"
                  checked={show}
                  onChange={(e) => setShow(e.target.checked)}
                />{" "}
                Afficher le mot de passe
              </label>
              <button
                disabled={submitting}
                className="button button-primary full"
                type="submit"
              >
                {submitting ? "Connexion..." : "Se connecter"}
              </button>
            </form>

            <div className="demo-roles" style={{ marginTop: 18 }}>
              {[
                [
                  "sarah.bensalem@masante.dz",
                  "Password123!",
                  "Compte Patient (Sarah Bensalem)",
                  "Pré-remplir les identifiants patient",
                ],
                [
                  "amel.benali@masante.dz",
                  "Password123!",
                  "Compte Médecin (Dr Amel Benali)",
                  "Pré-remplir les identifiants médecin",
                ],
                [
                  "admin@masante.dz",
                  "Admin123!",
                  "Compte Administrateur",
                  "Pré-remplir les identifiants admin",
                ],
              ].map(([email, pwd, title, desc]) => (
                <button
                  type="button"
                  key={email}
                  onClick={() => fillDemo(email, pwd)}
                >
                  <span>
                    <b>{title}</b>
                    <small>{desc}</small>
                  </span>
                  <ArrowRight size={17} />
                </button>
              ))}
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit(onRegisterSubmit)} className="form-stack">
            <div className="form-two">
              <label className="field">
                Prénom
                <input
                  {...register("prenom", { required: true, minLength: 2 })}
                  placeholder="Votre prénom"
                />
                {errors.prenom && <small>2 caractères minimum.</small>}
              </label>
              <label className="field">
                Nom
                <input
                  {...register("nom", { required: true, minLength: 2 })}
                  placeholder="Votre nom"
                />
                {errors.nom && <small>2 caractères minimum.</small>}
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
                {...register("telephone", { required: true, minLength: 8 })}
                placeholder="0550 00 00 00"
              />
              {errors.telephone && <small>Numéro valide requis.</small>}
            </label>
            {role === "medecin" && (
              <>
                <label className="field">
                  Spécialité
                  <select {...register("specialtyId", { required: true })}>
                    <option value="">Choisir une spécialité</option>
                    {specialties.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  {errors.specialtyId && <small>Choisissez une spécialité.</small>}
                </label>
                <div className="form-two">
                  <label className="field">
                    Numéro de licence
                    <input
                      {...register("licence", { required: true, minLength: 3 })}
                      placeholder="ALG-14001"
                    />
                    {errors.licence && <small>Ce champ est requis.</small>}
                  </label>
                  <label className="field">
                    Tarif (DA)
                    <input
                      type="number"
                      min="0"
                      defaultValue="2000"
                      {...register("tarif")}
                    />
                  </label>
                </div>
                <div className="form-two">
                  <label className="field">
                    Ville du cabinet
                    <input
                      {...register("ville")}
                      placeholder="Ex. Alger"
                    />
                  </label>
                  <label className="field">
                    Adresse du cabinet
                    <input
                      {...register("adresseCabinet")}
                      placeholder="Rue, quartier"
                    />
                  </label>
                </div>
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
                checked={show}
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
            <button
              disabled={submitting}
              className="button button-primary full"
              type="submit"
            >
              {submitting ? "Création en cours..." : "Créer mon compte"}
            </button>
          </form>
        )}

        <p className="auth-bottom">
          {isLogin ? "Nouveau sur MaSanté ?" : "Vous avez déjà un compte ?"}{" "}
          <Link to={isLogin ? "/register" : "/login"}>
            {isLogin ? "Créer un compte" : "Se connecter"}
          </Link>
        </p>
        {!isLogin && (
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
