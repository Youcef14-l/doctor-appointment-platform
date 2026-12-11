import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mapDoctorToUi, STATUS_CSS_CLASS, STATUS_LABELS } from "../src/utils/mappers.js";

describe("Frontend Mappers", () => {
  it("maps real profileImageUrl to photo and preserves null when absent (no fake fallback photos)", () => {
    const withPhoto = mapDoctorToUi({
      id: "doc-1",
      firstName: "Amel",
      lastName: "Benali",
      profileImageUrl: "https://example.supabase.co/storage/v1/object/public/doctor-profiles/a.webp",
      consultationFee: "2500",
      consultationDuration: 30,
      specialty: { name: "Cardiologie" },
      cabinet: { address: "12 Rue Didouche", city: "Alger" },
      averageRating: 4.8,
      reviewCount: 12,
      status: "ACTIVE",
    });

    assert.equal(
      withPhoto.photo,
      "https://example.supabase.co/storage/v1/object/public/doctor-profiles/a.webp",
    );
    assert.equal(withPhoto.prenom, "Amel");
    assert.equal(withPhoto.nom, "Benali");
    assert.equal(withPhoto.tarifConsultation, 2500);

    const withoutPhoto = mapDoctorToUi({
      id: "doc-2",
      firstName: "Karim",
      lastName: "Messaoudi",
      profileImageUrl: null,
    });
    assert.equal(withoutPhoto.photo, null);
    assert.equal(mapDoctorToUi(null), null);
  });

  it("maps canonical backend statuses to French labels and CSS classes", () => {
    assert.equal(STATUS_LABELS.PLANNED, "Planifié");
    assert.equal(STATUS_LABELS.CONFIRMED, "Confirmé");
    assert.equal(STATUS_CSS_CLASS.PLANNED, "PLANIFIE");
    assert.equal(STATUS_CSS_CLASS.CANCELLED, "ANNULE");
  });
});
