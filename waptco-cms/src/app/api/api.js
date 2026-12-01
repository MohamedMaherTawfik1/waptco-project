import axios from "axios";
import { clearCsrfToken, getCsrfToken, setCsrfToken } from "@/lib/csrf";
import { getLocale } from "@/lib/locale";
import { te } from "@/locales/errors";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3020/api/v1/admin";

const MUTATING = new Set(["post", "put", "patch", "delete"]);

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    Accept: "application/json",
  },
});

let csrfRefreshPromise = null;

api.interceptors.request.use(
  (config) => {
    const locale = getLocale();
    config.headers["Accept-Language"] = locale;
    config.headers["X-Locale"] = locale;

    const method = (config.method || "get").toLowerCase();
    if (MUTATING.has(method)) {
      const csrf = getCsrfToken();
      if (csrf) {
        config.headers["X-CSRF-Token"] = csrf;
      }
    }

    // Let the browser set multipart boundary for FormData
    if (typeof FormData !== "undefined" && config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    } else if (!config.headers["Content-Type"] && !(config.data instanceof FormData)) {
      config.headers["Content-Type"] = "application/json";
    }

    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => {
    const csrf = response?.data?.data?.csrfToken;
    if (csrf) {
      setCsrfToken(csrf);
    }
    return response;
  },
  async (error) => {
    const config = error?.config;
    const errorCode = error?.response?.data?.error?.code;
    if (errorCode === "CSRF_INVALID" && config && !config._csrfRetried) {
      config._csrfRetried = true;
      if (!csrfRefreshPromise) {
        csrfRefreshPromise = api
          .get("/auth/me")
          .then((response) => {
            const csrf = response?.data?.data?.csrfToken;
            if (!csrf) throw new Error("CSRF refresh returned no token");
            setCsrfToken(csrf);
            return csrf;
          })
          .finally(() => {
            csrfRefreshPromise = null;
          });
      }
      try {
        await csrfRefreshPromise;
        return api.request(config);
      } catch {
        return Promise.reject(error);
      }
    }

    if (error?.response?.status === 401 && typeof window !== "undefined") {
      clearCsrfToken();
      if (!window.location.pathname.startsWith("/login")) {
        const currentPath = window.location.pathname + window.location.search;
        window.location.href = `/login?next=${encodeURIComponent(currentPath)}`;
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Extract user-friendly error message from standard backend error response:
 * { error: { code, message, fields? } }
 */
export function getApiErrorMessage(error, fallback, localeOverride) {
  const locale = localeOverride || getLocale();
  const defaultFallback = fallback || te("errors.fallback", locale);

  if (!error?.response) {
    return te("errors.network", locale);
  }

  const errData = error.response.data?.error || error.response.data;
  const code = errData?.code;
  const message = errData?.message;
  const fields = errData?.fields;

  if (code === "ACCOUNT_INACTIVE" || code === "UNAUTHENTICATED") {
    const keyed = te(`errors.code.${code}`, locale);
    if (keyed && keyed !== `errors.code.${code}`) return keyed;
  }

  if (fields && typeof fields === "object") {
    // If _form general field error exists, prioritize it
    if (fields._form && Array.isArray(fields._form) && fields._form[0]) {
      return fields._form[0];
    }
    const first = Object.values(fields).flat()[0];
    if (first) {
      if (typeof first === "string" && first.startsWith("errors.")) {
        return te(first, locale);
      }
      return first;
    }
  }

  if (message && typeof message === "string") {
    return message;
  }

  if (code) {
    const keyed = te(`errors.code.${code}`, locale);
    if (keyed && keyed !== `errors.code.${code}`) return keyed;
  }

  return defaultFallback;
}

/**
 * Extract map of field errors from backend error response:
 * e.g. { "title.en": "Title is required.", "fileEn": "PDF is too large" }
 */
export function getApiFieldErrors(error) {
  const fields = error?.response?.data?.error?.fields;
  if (!fields || typeof fields !== "object") return {};
  const result = {};
  for (const [key, val] of Object.entries(fields)) {
    if (Array.isArray(val) && val.length > 0) {
      result[key] = val[0];
    } else if (typeof val === "string") {
      result[key] = val;
    }
  }
  return result;
}

/**
 * Check if the error is a 409 Conflict error (concurrency conflict, order conflict, etc.)
 */
export function isConflictError(error) {
  return error?.response?.status === 409 || error?.response?.data?.error?.code === "CONFLICT";
}

/**
 * Helper to perform multipart requests with JSON payload and file fields
 */
export async function sendMultipart(method, url, payload, files = {}) {
  const formData = new FormData();
  if (payload !== undefined && payload !== null) {
    formData.append("payload", typeof payload === "string" ? payload : JSON.stringify(payload));
  }
  if (files && typeof files === "object") {
    for (const [fieldName, file] of Object.entries(files)) {
      if (file == null) continue;

      const isBlob = typeof Blob !== "undefined" && file instanceof Blob;
      if (isBlob) {
        formData.append(fieldName, file);
      } else if (
        typeof file === "object" &&
        typeof file.arrayBuffer === "function" &&
        typeof file.name === "string"
      ) {
        // File objects from another browser realm can fail instanceof checks.
        // Re-wrap their bytes so the selected upload is not silently omitted.
        const blob = new Blob([await file.arrayBuffer()], {
          type: file.type || "",
        });
        formData.append(fieldName, blob, file.name);
      } else {
        throw new TypeError(`Upload field "${fieldName}" must be a File or Blob.`);
      }
    }
  }
  const config = {
    method: method.toLowerCase(),
    url,
    data: formData,
  };
  return api(config);
}

/**
 * Helper to download file (e.g. CSV export) from API endpoint as browser attachment
 */
export async function downloadApiFile(url, defaultFilename = "export.csv", params = {}) {
  const response = await api.get(url, {
    params,
    responseType: "blob",
  });
  let filename = defaultFilename;
  const disposition = response.headers["content-disposition"];
  if (disposition && disposition.indexOf("filename=") !== -1) {
    const filenameMatch = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
    if (filenameMatch && filenameMatch[1]) {
      filename = filenameMatch[1].replace(/['"]/g, "");
    }
  }
  const blob = new Blob([response.data], {
    type: response.headers["content-type"] || "application/octet-stream",
  });
  const downloadUrl = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.style.display = "none";
  a.href = downloadUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(downloadUrl);
  document.body.removeChild(a);
}

export default api;
