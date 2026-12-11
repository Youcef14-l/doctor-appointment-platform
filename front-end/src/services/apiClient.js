const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const TOKEN_KEY = "masante_token";

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

/**
 * Centralized HTTP client for communicating with the MaSanté REST API.
 * Automatically injects JWT Authorization headers and normalizes error payloads.
 */
export async function apiRequest(path, { method = "GET", body, params, skipAuthHandler = false } = {}) {
  const url = new URL(`${API_BASE}${path}`, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        url.searchParams.set(key, String(val));
      }
    });
  }

  const headers = {
    Accept: "application/json",
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(url.toString(), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Impossible de contacter le serveur. Vérifiez votre connexion.", 0);
  }

  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  if (!res.ok) {
    const message = json?.message || `Erreur serveur (${res.status})`;
    if (res.status === 401 && !skipAuthHandler && unauthorizedHandler) {
      unauthorizedHandler(message);
    }
    throw new ApiError(message, res.status, json?.errors || []);
  }

  return json;
}

/**
 * Uploads multipart/form-data to the MaSanté REST API with JWT authentication
 * and real upload progress reporting via XMLHttpRequest.
 */
export function apiUpload(path, formData, { onProgress } = {}) {
  const url = new URL(`${API_BASE}${path}`, window.location.origin);
  const token = getStoredToken();

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url.toString());
    xhr.setRequestHeader("Accept", "application/json");
    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }

    if (typeof onProgress === "function") {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      };
    }

    xhr.onload = () => {
      let json = null;
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        json = null;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(json);
        return;
      }

      const message = json?.message || `Erreur serveur (${xhr.status})`;
      if (xhr.status === 401 && unauthorizedHandler) {
        unauthorizedHandler(message);
      }
      reject(new ApiError(message, xhr.status, json?.errors || []));
    };

    xhr.onerror = () => {
      reject(
        new ApiError(
          "Impossible de contacter le serveur. Vérifiez votre connexion.",
          0,
        ),
      );
    };

    xhr.send(formData);
  });
}
