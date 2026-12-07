import { apiRequest } from "./apiClient";

export const authApi = {
  login(credentials) {
    return apiRequest("/auth/login", {
      method: "POST",
      body: credentials,
      skipAuthHandler: true,
    });
  },

  registerPatient(payload) {
    return apiRequest("/auth/register/patient", {
      method: "POST",
      body: payload,
      skipAuthHandler: true,
    });
  },

  registerDoctor(payload) {
    return apiRequest("/auth/register/doctor", {
      method: "POST",
      body: payload,
      skipAuthHandler: true,
    });
  },

  logout() {
    return apiRequest("/auth/logout", {
      method: "POST",
      skipAuthHandler: true,
    });
  },

  getMe() {
    return apiRequest("/auth/me");
  },

  updateMe(payload) {
    return apiRequest("/auth/me", {
      method: "PATCH",
      body: payload,
    });
  },

  changePassword(payload) {
    return apiRequest("/auth/password", {
      method: "PATCH",
      body: payload,
    });
  },
};
