import { apiRequest } from "./apiClient";

export const appointmentsApi = {
  create(payload) {
    return apiRequest("/appointments", {
      method: "POST",
      body: payload,
    });
  },

  listMe(params) {
    return apiRequest("/appointments/me", { params });
  },

  getById(id) {
    return apiRequest(`/appointments/${id}`);
  },

  reschedule(id, payload) {
    return apiRequest(`/appointments/${id}/reschedule`, {
      method: "PATCH",
      body: payload,
    });
  },

  updateStatus(id, payload) {
    return apiRequest(`/appointments/${id}/status`, {
      method: "PATCH",
      body: payload,
    });
  },

  recordConsultation(payload) {
    return apiRequest("/consultations", {
      method: "POST",
      body: payload,
    });
  },

  getConsultation(appointmentId) {
    return apiRequest(`/consultations/appointment/${appointmentId}`);
  },

  submitEvaluation(payload) {
    return apiRequest("/evaluations", {
      method: "POST",
      body: payload,
    });
  },

  getMyEvaluations() {
    return apiRequest("/evaluations/me");
  },

  getEvaluationHighlights() {
    return apiRequest("/evaluations/highlights");
  },
};
