import axios from "axios";
import { storeInstance as store } from "@/redux/store";
import { setTokens, loggedOut } from "@/redux/reducers/AuthReducer";
import { AxiosError, CanceledError, type AxiosAdapter } from "axios";

// ! To simulate offline mode set this in the console
// localStorage.setItem('offline', '1'); location.reload();

// !To End simulating offline mode set this in the console
// localStorage.removeItem("offline"); location.reload();

export const api = axios.create({
  baseURL: "/api",
});

const offlineAdapter: AxiosAdapter = (config) =>
  new Promise((_, reject) => {
    const cancel = () =>
      reject(new CanceledError(undefined, undefined, config));
    if (config.signal?.aborted) return cancel();
    config.signal?.addEventListener?.("abort", cancel);

    setTimeout(
      () =>
        reject(
          new AxiosError(
            "Simulated network timeout",
            AxiosError.ECONNABORTED,
            config,
          ),
        ),
      config.timeout || 30_000,
    );
  });

// after axios.create(); `api` is your instance
if (import.meta.env.DEV && localStorage.getItem("offline") === "1") {
  api.defaults.adapter = offlineAdapter;
}

api.interceptors.request.use((config) => {
  const token = store.getState().auth.accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

export async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = store.getState().auth.refreshToken;
  if (!refreshToken) return null;

  try {
    const response = await api.post(
      "auth/refresh",
      { refreshToken },
      { timeout: 3000 },
    );
    const { accessToken, refreshToken: newRefreshToken } = response.data;

    store.dispatch(setTokens({ accessToken, refreshToken: newRefreshToken }));
    return accessToken as string;
  } catch {
    store.dispatch(loggedOut());
    return null;
  }
}

export async function logout() {
  const refreshToken = store.getState().auth.refreshToken;

  if (refreshToken) {
    try {
      await api.post("Auth/revoke", { refreshToken });
    } catch (error) {
      console.error(error);
    }
  }

  store.dispatch(loggedOut());
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      originalRequest.url === "auth/refresh"
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    if (!refreshPromise) {
      refreshPromise = refreshAccessToken().finally(() => {
        refreshPromise = null;
      });
    }

    const newToken = await refreshPromise;

    if (!newToken) {
      return Promise.reject(error);
    }

    originalRequest.headers.Authorization = `Bearer ${newToken}`;
    return api(originalRequest);
  },
);
