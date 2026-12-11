import { useEffect, useRef, useState } from "react";
import { ImagePlus, Trash2, Upload, X, CheckCircle2, AlertCircle } from "lucide-react";
import { useApp } from "@/src/context/app-context";
import { doctorsApi } from "@/src/services/doctorsApi";
import { DoctorAvatar } from "@/components/doctor/doctor-avatar";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function DoctorProfileImageManager() {
  const { user, refreshUser, refreshCatalog, notify } = useApp();
  const inputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const currentPhoto = user?.doctor?.profileImageUrl || null;

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const resetSelection = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl("");
    setProgress(0);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleFileSelect = (file) => {
    setErrorMsg("");
    setSuccessMsg("");
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrorMsg("Format non supporté. Utilisez JPEG, PNG ou WebP.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setErrorMsg("L’image ne doit pas dépasser 5 Mo.");
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUpload = async () => {
    if (!selectedFile || uploading) return;
    setUploading(true);
    setProgress(0);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await doctorsApi.uploadProfileImage(selectedFile, (pct) => setProgress(pct));
      await Promise.all([refreshUser(), refreshCatalog()]);
      resetSelection();
      setSuccessMsg("Votre photo de profil a été mise à jour.");
      notify("Photo de profil mise à jour");
    } catch (err) {
      setErrorMsg(err.message || "Échec du téléversement de la photo.");
      notify(err.message || "Échec du téléversement", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    if (!currentPhoto || removing) return;
    setRemoving(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await doctorsApi.deleteProfileImage();
      await Promise.all([refreshUser(), refreshCatalog()]);
      resetSelection();
      setSuccessMsg("Photo de profil supprimée.");
      notify("Photo de profil supprimée");
    } catch (err) {
      setErrorMsg(err.message || "Impossible de supprimer la photo.");
      notify(err.message || "Impossible de supprimer la photo", "error");
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="surface form-card profile-image-card">
      <h2>Photo de profil professionnelle</h2>
      <p>
        Ajoutez une photo claire et professionnelle. Elle sera visible sur votre
        fiche publique, dans les résultats de recherche et lors de la prise de rendez-vous.
      </p>

      <div className="profile-image-manager">
        <div className="profile-image-preview-wrap">
          <DoctorAvatar
            src={previewUrl || currentPhoto}
            firstName={user?.firstName}
            lastName={user?.lastName}
            className="profile-image-preview"
          />
          {previewUrl && (
            <span className="profile-image-badge">Aperçu</span>
          )}
        </div>

        <div className="profile-image-controls">
          <div
            className={`image-dropzone ${dragOver ? "drag-over" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFileSelect(file);
            }}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              id="doctor-profile-image-input"
              onChange={(e) => handleFileSelect(e.target.files?.[0])}
            />
            <ImagePlus size={22} aria-hidden="true" />
            <div>
              <strong>Glissez-déposez une image ici</strong>
              <small>JPEG, PNG ou WebP — 5 Mo maximum</small>
            </div>
            <label
              htmlFor="doctor-profile-image-input"
              className="button button-soft"
            >
              {currentPhoto ? "Choisir une nouvelle photo" : "Choisir une photo"}
            </label>
          </div>

          {selectedFile && (
            <div className="image-selected-bar">
              <span className="image-file-meta">
                {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} Mo)
              </span>
              <div className="image-actions-row">
                <button
                  type="button"
                  className="button button-primary"
                  onClick={handleUpload}
                  disabled={uploading}
                >
                  <Upload size={16} />
                  {uploading ? `Envoi (${progress}%)...` : "Enregistrer la photo"}
                </button>
                <button
                  type="button"
                  className="button button-soft"
                  onClick={resetSelection}
                  disabled={uploading}
                >
                  <X size={16} /> Annuler
                </button>
              </div>
            </div>
          )}

          {uploading && (
            <div
              className="upload-progress-track"
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="upload-progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}

          {currentPhoto && !selectedFile && (
            <div className="image-actions-row">
              <button
                type="button"
                className="button button-soft danger-text"
                onClick={handleRemove}
                disabled={removing}
              >
                <Trash2 size={16} />
                {removing ? "Suppression..." : "Supprimer la photo actuelle"}
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="notice error" role="alert">
              <AlertCircle size={16} /> {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="notice success" role="status">
              <CheckCircle2 size={16} /> {successMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
