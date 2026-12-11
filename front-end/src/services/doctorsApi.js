import { apiRequest, apiUpload } from "./apiClient";

export const doctorsApi = {
  search(params) {
    return apiRequest("/doctors", { params });
  },

  getCities() {
    return apiRequest("/doctors/cities");
  },

  getById(id) {
    return apiRequest(`/doctors/${id}`);
  },

  getAvailableSlots(id, date) {
    return apiRequest(`/doctors/${id}/available-slots`, { params: { date } });
  },

  getMyPatients() {
    return apiRequest("/doctors/me/patients");
  },

  getMyCabinet() {
    return apiRequest("/cabinets/me");
  },

  upsertMyCabinet(payload) {
    return apiRequest("/cabinets/me", {
      method: "PUT",
      body: payload,
    });
  },

  deleteMyCabinet() {
    return apiRequest("/cabinets/me", { method: "DELETE" });
  },

  getMySchedules() {
    return apiRequest("/availability/me/schedules");
  },

  replaceMySchedules(schedules) {
    return apiRequest("/availability/me/schedules", {
      method: "PUT",
      body: { schedules },
    });
  },

  getMyUnavailabilities() {
    return apiRequest("/availability/me/unavailabilities");
  },

  createUnavailability(payload) {
    return apiRequest("/availability/me/unavailabilities", {
      method: "POST",
      body: payload,
    });
  },

  deleteUnavailability(id) {
    return apiRequest(`/availability/me/unavailabilities/${id}`, {
      method: "DELETE",
    });
  },

  uploadProfileImage(file, onProgress) {
    const formData = new FormData();
    formData.append("image", file);
    return apiUpload("/doctors/me/profile-image", formData, { onProgress });
  },

  deleteProfileImage() {
    return apiRequest("/doctors/me/profile-image", {
      method: "DELETE",
    });
  },
};
