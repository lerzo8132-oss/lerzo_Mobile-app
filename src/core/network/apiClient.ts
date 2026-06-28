/**
 * ============================================================
 * LERZO STAFF — Axios API Client
 * ============================================================
 * Configured with:
 *  - Centralized base URL from src/config/api.ts
 *  - JWT auto-injection on every request
 *  - Full request/response/error logging in DEV mode
 *  - User-friendly error messages
 *  - Auto-logout on 401
 * ============================================================
 */

import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../../config/api';
import { getToken } from '../storage/secureStore';

// ── Create Instance ──────────────────────────────────────────
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// ── DEV: Log helper ──────────────────────────────────────────
const log = {
  request: (_config: InternalAxiosRequestConfig) => {
    return;
  },
  response: (_response: AxiosResponse) => {
    return;
  },
  error: (error: AxiosError) => {
    if (!__DEV__) return;
    if (error.config?.headers?.['X-Lerzo-Silent-Auth'] === '1') {
      return;
    }
    const config = error.config;
    console.error(
      `\n❌ [API ERROR]\n` +
      `   URL     : ${config?.baseURL}${config?.url}\n` +
      `   Method  : ${config?.method?.toUpperCase()}\n` +
      `   Code    : ${error.code}\n` +
      `   Message : ${error.message}\n` +
      `   Response: ${error.response ? JSON.stringify(error.response.data, null, 2) : '(no response — possible network/CORS issue)'}\n`
    );
  },
};

const AUTH_ENDPOINTS_WITHOUT_RETRY = [
  '/auth/refresh',
  '/auth/logout',
  '/auth/send-otp-or-start',
  '/auth/firebase-phone-login',
];

const clearLocalSession = async () => {
  const { clearAuthStorage } = require('../storage/secureStore');
  const { useAuthStore } = require('../../features/auth/useAuthStore');
  await clearAuthStorage();
  useAuthStore.setState({
    token: null,
    refreshToken: null,
    staff: null,
    centre: null,
    isAuthenticated: false,
    pendingCentres: [],
    logoutTimerId: null,
  });
};

// ── Request Interceptor: Inject JWT token ────────────────────
apiClient.interceptors.request.use(
  async (config) => {
    const token = await getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Let axios set multipart boundary automatically on Android/iOS release builds.
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    log.request(config);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ── Response Interceptor: Log + handle errors ────────────────
apiClient.interceptors.response.use(
  (response) => {
    log.response(response);
    return response;
  },
  async (error: AxiosError) => {
    log.error(error);

    const requestUrl = error.config?.url || '';
    const isSilentAuth = error.config?.headers?.['X-Lerzo-Silent-Auth'] === '1';
    const isAuthEndpoint = AUTH_ENDPOINTS_WITHOUT_RETRY.some((path) => requestUrl.includes(path));

    if (isSilentAuth || isAuthEndpoint) {
      return Promise.reject(error);
    }

    // Auto-logout on 401 — try refresh token first
    if (error.response?.status === 401 && !error.config?.headers?.['X-Lerzo-Retry']) {
      const { useAuthStore } = require('../../features/auth/useAuthStore');
      const refreshed = await useAuthStore.getState().refreshAccessToken();
      if (refreshed && error.config) {
        const retryConfig = {
          ...error.config,
          headers: {
            ...(error.config.headers || {}),
            'X-Lerzo-Retry': '1',
          },
        };
        const token = await getToken();
        if (token) {
          retryConfig.headers.Authorization = `Bearer ${token}`;
        }
        return apiClient.request(retryConfig);
      }
      await clearLocalSession();
    }

    if (error.response?.status === 403) {
      const message = (error.response.data as any)?.error || '';
      if (message.toLowerCase().includes('disabled')) {
        await clearLocalSession();
        const { useAuthStore } = require('../../features/auth/useAuthStore');
        useAuthStore.setState({ error: message });
      }
    }

    // ── Transform to user-friendly error message ─────────────
    if (!error.response) {
      // No response means the request never reached the server
      const friendlyError = new Error(
        'Cannot connect to server.\n\n' +
        'Please check:\n' +
        '• Internet connection is active\n' +
        '• Production server is reachable\n' +
        '• API URL is correct'
      );
      (friendlyError as any).isNetworkError = true;
      (friendlyError as any).originalError = error;
      return Promise.reject(friendlyError);
    }

    return Promise.reject(error);
  }
);

export default apiClient;
