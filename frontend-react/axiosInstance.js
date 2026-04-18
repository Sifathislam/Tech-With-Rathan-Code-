import axios from "axios";
import ReactGA from "react-ga4";

function getCsrfToken() {
  const match = document.cookie.match(/(^|;\s*)csrftoken=([^;]+)/);
  return match ? decodeURIComponent(match[2]) : null;
}

const baseURL = import.meta.env.VITE_BACKEND_URL;

const axiosInstance = axios.create({
  baseURL,
  xsrfCookieName: "XSRF-TOKEN",
  xsrfHeaderName: "X-CSRFToken",
  withCredentials: true,
});

// IMPORTANT: use a separate client for refresh (no interceptors)
const refreshClient = axios.create({
  baseURL,
  withCredentials: true,
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });
  failedQueue = [];
};

axiosInstance.interceptors.request.use(
  (config) => {
    config.headers = config.headers || {};

    // CSRF only needed for unsafe methods (POST/PUT/PATCH/DELETE)
    const method = (config.method || "get").toLowerCase();
    if (["post", "put", "patch", "delete"].includes(method)) {
      const csrfToken = getCsrfToken();
      if (csrfToken) config.headers["X-CSRFToken"] = csrfToken;
    }

    const token = localStorage.getItem("accessToken");
    if (token) config.headers["Authorization"] = `Bearer ${token}`;

    // GA tracking (guard config.method)
    ReactGA.event({
      category: "API",
      action: "Call",
      label: `${(config.method || "GET").toUpperCase()} ${config.url}`,
    });

    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (!error.response) return Promise.reject(error);

    const status = error.response.status;
    const refreshToken = localStorage.getItem("refreshToken");

    //  DO NOT refresh if:
    // - not 401
    // - already retried
    // - no refresh token
    // - this request IS the refresh endpoint
    const isRefreshEndpoint =
      originalRequest?.url?.includes("/token/refresh/") ||
      originalRequest?.url?.includes("token/refresh");

    if (status !== 401 || originalRequest._retry || !refreshToken || isRefreshEndpoint) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((newAccess) => {
          originalRequest.headers["Authorization"] = `Bearer ${newAccess}`;
          return axiosInstance(originalRequest);
        })
        .catch((err) => Promise.reject(err));
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const res = await refreshClient.post("/token/refresh/", { refresh: refreshToken });

      const newAccess = res.data.access;
      const newRefresh = res.data.refresh; // may be undefined depending on settings

      localStorage.setItem("accessToken", newAccess);
      if (newRefresh) localStorage.setItem("refreshToken", newRefresh);

      processQueue(null, newAccess);

      originalRequest.headers["Authorization"] = `Bearer ${newAccess}`;
      return axiosInstance(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);

      // force logout
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      window.location.href = "/login";
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default axiosInstance;
