import axios from 'axios';

export const API_BASE_URL: string = __API_BASE_URL__;
export const TOKEN_STORAGE_KEY = 'wms_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Storage unavailable (private mode etc.): the session simply won't survive a reload.
  }
}

export const http = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

http.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) config.headers.Authorization = `Token ${token}`;
  return config;
});

// Listeners notified when the API rejects our token (expired, user deactivated, ...).
type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    // A 401 from the login call is just "bad credentials"; anywhere else the session is gone.
    const isLoginCall = axios.isAxiosError(error) && Boolean(error.config?.url?.includes('/auth/login/'));
    if (axios.isAxiosError(error) && error.response?.status === 401 && !isLoginCall) {
      setStoredToken(null);
      unauthorizedListeners.forEach((listener) => listener());
    }
    return Promise.reject(error);
  },
);
