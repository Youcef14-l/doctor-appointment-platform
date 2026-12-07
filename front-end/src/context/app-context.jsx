import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from "../services/apiClient";
import { authApi } from "../services/authApi";
import { doctorsApi } from "../services/doctorsApi";
import { platformApi } from "../services/platformApi";

const AppContext = createContext(null);

function getFavoritesKey(userId) {
  return `masante_favorites_${userId || "guest"}`;
}

function readFavorites(userId) {
  try {
    const raw = localStorage.getItem(getFavoritesKey(userId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(getStoredToken()));
  const [specialties, setSpecialties] = useState([]);
  const [cities, setCities] = useState([]);
  const [plans, setPlans] = useState([]);
  const [favorites, setFavorites] = useState(() => readFavorites(null));
  const [toast, setToast] = useState({ message: "", type: "info" });

  const notify = useCallback((message, type = "info") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev.message === message ? { message: "", type: "info" } : prev));
    }, 3800);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setStoredToken(null);
      setUser(null);
      notify("Votre session a expiré. Veuillez vous reconnecter.", "error");
    });
    return () => setUnauthorizedHandler(null);
  }, [notify]);

  const refreshCatalog = useCallback(async () => {
    try {
      const [specRes, cityRes, planRes] = await Promise.all([
        platformApi.listSpecialties(),
        doctorsApi.getCities(),
        platformApi.listPlans(),
      ]);
      setSpecialties(specRes.data || []);
      setCities(cityRes.data || []);
      setPlans(planRes.data || []);
    } catch {
      // Non-blocking catalog load
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setAuthLoading(false);
      return null;
    }
    try {
      const res = await authApi.getMe();
      setUser(res.data);
      setFavorites(readFavorites(res.data?.id));
      return res.data;
    } catch {
      setStoredToken(null);
      setUser(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
    refreshUser();
  }, [refreshCatalog, refreshUser]);

  const login = async (credentials) => {
    const res = await authApi.login(credentials);
    setStoredToken(res.data.token);
    setUser(res.data.user);
    setFavorites(readFavorites(res.data.user?.id));
    return res.data.user;
  };

  const registerPatient = async (payload) => {
    const res = await authApi.registerPatient(payload);
    setStoredToken(res.data.token);
    setUser(res.data.user);
    setFavorites(readFavorites(res.data.user?.id));
    return res.data.user;
  };

  const registerDoctor = async (payload) => {
    const res = await authApi.registerDoctor(payload);
    setStoredToken(res.data.token);
    setUser(res.data.user);
    setFavorites(readFavorites(res.data.user?.id));
    return res.data.user;
  };

  const logout = async () => {
    try {
      if (getStoredToken()) {
        await authApi.logout();
      }
    } catch {
      // Ignore network errors during logout cleanup
    } finally {
      setStoredToken(null);
      setUser(null);
      setFavorites(readFavorites(null));
      notify("Vous êtes déconnecté.");
    }
  };

  const toggleFavorite = (doctorId) => {
    setFavorites((prev) => {
      const exists = prev.includes(doctorId);
      const next = exists ? prev.filter((id) => id !== doctorId) : [...prev, doctorId];
      try {
        localStorage.setItem(getFavoritesKey(user?.id), JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      notify(exists ? "Retiré des favoris" : "Ajouté aux favoris");
      return next;
    });
  };

  // Maps DB roles to UI route spaces
  const uiRole =
    user?.role === "PATIENT"
      ? "patient"
      : user?.role === "DOCTOR"
        ? "medecin"
        : user?.role === "ADMIN"
          ? "admin"
          : null;

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        uiRole,
        authLoading,
        login,
        registerPatient,
        registerDoctor,
        logout,
        refreshUser,
        refreshCatalog,
        specialties,
        cities,
        plans,
        favorites,
        toggleFavorite,
        notify,
      }}
    >
      {children}
      {toast.message && (
        <div
          role="status"
          className="toast"
          style={
            toast.type === "error"
              ? { background: "#b91c1c", color: "#fff" }
              : undefined
          }
        >
          {toast.message}
        </div>
      )}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
