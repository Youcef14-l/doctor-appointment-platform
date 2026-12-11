import { apiRequest } from "./apiClient";

export const platformApi = {
  // Public catalog
  listSpecialties(includeInactive = false) {
    return apiRequest("/specialties", {
      params: includeInactive ? { includeInactive: "true" } : undefined,
    });
  },

  listPlans(includeInactive = false) {
    return apiRequest("/subscriptions/plans", {
      params: includeInactive ? { includeInactive: "true" } : undefined,
    });
  },

  // Doctor subscriptions & payments
  getMySubscriptions() {
    return apiRequest("/subscriptions/me");
  },

  subscribe(planId) {
    return apiRequest("/subscriptions", {
      method: "POST",
      body: { planId },
    });
  },

  cancelSubscription(id) {
    return apiRequest(`/subscriptions/${id}/cancel`, { method: "PATCH" });
  },

  processPayment(payload) {
    return apiRequest("/payments/process", {
      method: "POST",
      body: payload,
    });
  },

  getMyPayments() {
    return apiRequest("/payments/me");
  },

  // Notifications
  getMyNotifications() {
    return apiRequest("/notifications/me");
  },

  markNotificationRead(id) {
    return apiRequest(`/notifications/${id}/read`, { method: "PATCH" });
  },

  markAllNotificationsRead() {
    return apiRequest("/notifications/read-all", { method: "PATCH" });
  },

  // Patient favorites
  getMyFavorites() {
    return apiRequest("/favorites/me");
  },

  addFavorite(doctorId) {
    return apiRequest(`/favorites/${doctorId}`, { method: "POST" });
  },

  removeFavorite(doctorId) {
    return apiRequest(`/favorites/${doctorId}`, { method: "DELETE" });
  },

  // Administration
  adminDashboard() {
    return apiRequest("/admin/dashboard");
  },

  adminDoctors(params) {
    return apiRequest("/admin/doctors", { params });
  },

  adminPatients(params) {
    return apiRequest("/admin/patients", { params });
  },

  adminUpdateDoctorStatus(id, status) {
    return apiRequest(`/admin/doctors/${id}/status`, {
      method: "PATCH",
      body: { status },
    });
  },

  adminUpdateUserStatus(id, status) {
    return apiRequest(`/admin/users/${id}/status`, {
      method: "PATCH",
      body: { status },
    });
  },

  adminAppointments(params) {
    return apiRequest("/admin/appointments", { params });
  },

  adminSubscriptions(params) {
    return apiRequest("/admin/subscriptions", { params });
  },

  adminPayments(params) {
    return apiRequest("/admin/payments", { params });
  },

  adminCreateSpecialty(payload) {
    return apiRequest("/specialties", { method: "POST", body: payload });
  },

  adminUpdateSpecialty(id, payload) {
    return apiRequest(`/specialties/${id}`, { method: "PATCH", body: payload });
  },

  adminDeleteSpecialty(id) {
    return apiRequest(`/specialties/${id}`, { method: "DELETE" });
  },

  adminCreatePlan(payload) {
    return apiRequest("/subscriptions/plans", { method: "POST", body: payload });
  },

  adminUpdatePlan(id, payload) {
    return apiRequest(`/subscriptions/plans/${id}`, { method: "PATCH", body: payload });
  },

  adminVerifyPayment(id, payload) {
    return apiRequest(`/payments/${id}/verify`, { method: "PATCH", body: payload });
  },
};
