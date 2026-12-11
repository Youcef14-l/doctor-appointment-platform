import { useEffect, useState } from "react";
import { Stethoscope } from "lucide-react";

/**
 * Displays a doctor's real profile image when available and falls back cleanly
 * to a professional medical initials avatar when no photo is set or loading fails.
 */
export function DoctorAvatar({
  src,
  firstName = "",
  lastName = "",
  alt,
  className = "",
  decorative = false,
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const initials = `${firstName?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase();
  const label = alt || `Dr ${firstName} ${lastName}`.trim();

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={decorative ? "" : label}
        className={className}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <div
      className={`doctor-avatar-fallback ${className}`.trim()}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? "true" : undefined}
    >
      <Stethoscope size={24} className="doctor-avatar-icon" aria-hidden="true" />
      {initials ? <span className="doctor-avatar-initials">{initials}</span> : null}
    </div>
  );
}
