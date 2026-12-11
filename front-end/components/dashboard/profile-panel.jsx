import { useState } from "react";
import { useApp } from "@/src/context/app-context";
import { authApi } from "@/src/services/authApi";
import { doctorsApi } from "@/src/services/doctorsApi";
import { DoctorProfileImageManager } from "@/components/dashboard/doctor-image-manager";

export function ProfileForm({ section }) {
  const { user, specialties, refreshUser, refreshCatalog, notify } = useApp();
  const isDoctor = section === "medecin-espace";
  const isPatient = section === "compte";

  const [saving, setSaving] = useState(false);
  const [savingCabinet, setSavingCabinet] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const f = new FormData(e.currentTarget);
    setSaving(true);
    try {
      const payload = {
        firstName: String(f.get("firstName") || "").trim(),
        lastName: String(f.get("lastName") || "").trim(),
        phone: String(f.get("phone") || "").trim(),
      };
      if (isPatient) {
        const dob = String(f.get("dateOfBirth") || "").trim();
        payload.dateOfBirth = dob || null;
        payload.address = String(f.get("address") || "").trim() || null;
        const gender = String(f.get("gender") || "").trim();
        payload.gender = gender || null;
      }
      if (isDoctor) {
        payload.biography = String(f.get("biography") || "").trim() || null;
        payload.specialtyId = String(f.get("specialtyId") || "");
        payload.consultationFee = Number(f.get("consultationFee") || 0);
        payload.consultationDuration = Number(f.get("consultationDuration") || 30);
      }
      await authApi.updateMe(payload);
      await refreshUser();
      notify("Modifications enregistrées");
    } catch (err) {
      notify(err.message || "Erreur lors de la mise à jour", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleCabinetSubmit = async (e) => {
    e.preventDefault();
    if (savingCabinet) return;
    const f = new FormData(e.currentTarget);
    setSavingCabinet(true);
    try {
      await doctorsApi.upsertMyCabinet({
        name: String(f.get("cabinetName") || "").trim(),
        address: String(f.get("cabinetAddress") || "").trim(),
        city: String(f.get("cabinetCity") || "").trim(),
        phone: String(f.get("cabinetPhone") || "").trim() || null,
        description: String(f.get("cabinetDescription") || "").trim() || null,
      });
      await Promise.all([refreshUser(), refreshCatalog()]);
      notify("Cabinet mis à jour");
    } catch (err) {
      notify(err.message || "Erreur lors de l’enregistrement du cabinet", "error");
    } finally {
      setSavingCabinet(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (savingPwd) return;
    const form = e.currentTarget;
    const f = new FormData(form);
    setSavingPwd(true);
    try {
      await authApi.changePassword({
        currentPassword: String(f.get("currentPassword") || ""),
        newPassword: String(f.get("newPassword") || ""),
      });
      form.reset();
      notify("Mot de passe mis à jour");
    } catch (err) {
      notify(err.message || "Impossible de modifier le mot de passe", "error");
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="form-stack">
      {isDoctor && <DoctorProfileImageManager />}
      <div className="surface form-card">
        <h2>Informations personnelles</h2>
        <p>Mettez à jour les informations de votre compte.</p>
        <form className="form-stack" onSubmit={handleProfileSubmit}>
          <div className="form-two">
            <label className="field">
              Prénom
              <input name="firstName" defaultValue={user?.firstName || ""} required />
            </label>
            <label className="field">
              Nom
              <input name="lastName" defaultValue={user?.lastName || ""} required />
            </label>
          </div>
          <label className="field">
            Adresse e-mail
            <input type="email" value={user?.email || ""} disabled />
          </label>
          <label className="field">
            Téléphone
            <input name="phone" type="tel" defaultValue={user?.phone || ""} required />
          </label>

          {isPatient && (
            <>
              <div className="form-two">
                <label className="field">
                  Date de naissance
                  <input
                    name="dateOfBirth"
                    type="date"
                    defaultValue={
                      user?.patient?.dateOfBirth
                        ? String(user.patient.dateOfBirth).slice(0, 10)
                        : ""
                    }
                  />
                </label>
                <label className="field">
                  Genre
                  <select name="gender" defaultValue={user?.patient?.gender || ""}>
                    <option value="">Non précisé</option>
                    <option value="FEMALE">Femme</option>
                    <option value="MALE">Homme</option>
                  </select>
                </label>
              </div>
              <label className="field">
                Adresse
                <input
                  name="address"
                  defaultValue={user?.patient?.address || ""}
                  placeholder="Votre adresse"
                />
              </label>
            </>
          )}

          {isDoctor && (
            <>
              <label className="field">
                Spécialité
                <select
                  name="specialtyId"
                  defaultValue={user?.doctor?.specialtyId || ""}
                  required
                >
                  {specialties.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Biographie
                <textarea
                  name="biography"
                  defaultValue={user?.doctor?.biography || ""}
                  rows={3}
                />
              </label>
              <div className="form-two">
                <label className="field">
                  Tarif de consultation (DA)
                  <input
                    name="consultationFee"
                    type="number"
                    min="0"
                    defaultValue={user?.doctor?.consultationFee ?? 2000}
                    required
                  />
                </label>
                <label className="field">
                  Durée (minutes)
                  <input
                    name="consultationDuration"
                    type="number"
                    min="5"
                    max="240"
                    defaultValue={user?.doctor?.consultationDuration ?? 30}
                    required
                  />
                </label>
              </div>
            </>
          )}

          <button className="button button-primary" type="submit" disabled={saving}>
            {saving ? "Enregistrement..." : "Enregistrer les modifications"}
          </button>
        </form>
      </div>

      {isDoctor && (
        <div className="surface form-card">
          <h2>Mon cabinet</h2>
          <p>Renseignez les coordonnées de votre lieu de consultation.</p>
          <form className="form-stack" onSubmit={handleCabinetSubmit}>
            <label className="field">
              Nom du cabinet
              <input
                name="cabinetName"
                defaultValue={user?.doctor?.cabinet?.name || ""}
                placeholder="Ex. Cabinet Médical El-Azhar"
                required
              />
            </label>
            <div className="form-two">
              <label className="field">
                Ville / Wilaya
                <input
                  name="cabinetCity"
                  defaultValue={user?.doctor?.cabinet?.city || ""}
                  placeholder="Ex. Alger"
                  required
                />
              </label>
              <label className="field">
                Téléphone du cabinet
                <input
                  name="cabinetPhone"
                  defaultValue={user?.doctor?.cabinet?.phone || ""}
                  placeholder="021 00 00 00"
                />
              </label>
            </div>
            <label className="field">
              Adresse complète
              <input
                name="cabinetAddress"
                defaultValue={user?.doctor?.cabinet?.address || ""}
                placeholder="Rue, numéro..."
                required
              />
            </label>
            <label className="field">
              Description
              <textarea
                name="cabinetDescription"
                defaultValue={user?.doctor?.cabinet?.description || ""}
                rows={2}
              />
            </label>
            <button
              className="button button-primary"
              type="submit"
              disabled={savingCabinet}
            >
              {savingCabinet ? "Enregistrement..." : "Enregistrer le cabinet"}
            </button>
          </form>
        </div>
      )}

      <div className="surface form-card">
        <h2>Sécurité du compte</h2>
        <p>Modifiez votre mot de passe.</p>
        <form className="form-stack" onSubmit={handlePasswordSubmit}>
          <label className="field">
            Mot de passe actuel
            <input name="currentPassword" type="password" required />
          </label>
          <label className="field">
            Nouveau mot de passe (8 caractères minimum)
            <input name="newPassword" type="password" minLength={8} required />
          </label>
          <button className="button button-outline" type="submit" disabled={savingPwd}>
            {savingPwd ? "Mise à jour..." : "Changer le mot de passe"}
          </button>
        </form>
      </div>
    </div>
  );
}
