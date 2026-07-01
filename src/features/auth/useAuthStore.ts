import { create } from 'zustand';
import { apiClient } from '../../core/network/apiClient';
import { ENDPOINTS } from '../../config/api';
import {
  saveToken,
  getToken,
  saveRefreshToken,
  getRefreshToken,
  clearAuthStorage,
  saveCentreCode,
  getCentreCode,
  saveSessionLoginAt,
  getSessionLoginAt,
  saveLastAttendanceDate,
  getLastAttendanceDate,
  getLocalDateKey,
  SESSION_TIMEOUT_MS,
  clearSessionAttendanceCache,
} from '../../core/storage/secureStore';

export interface Staff {
  id: number;
  name: string;
  email: string;
  role: string;
  phone?: string;
  week_off_days?: string[];
  assigned_batches?: {
    id: number;
    name: string;
    start_time: string;
    end_time: string;
  }[];
}

export interface Centre {
  name: string;
  center_name: string;
  center_code?: string;
  attendance_radius_meters: number;
  latitude: number;
  longitude: number;
}

const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please login again.';

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  staff: Staff | null;
  centre: Centre | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  logoutTimerId: number | null;
  login: (email: string, password: string) => Promise<boolean>;
  refreshAccessToken: () => Promise<boolean>;
  logout: (message?: string) => Promise<void>;
  restoreSession: () => Promise<void>;
  scheduleAutoLogout: () => void;
  cancelAutoLogout: () => void;
  clearError: () => void;
  onAppForeground: () => Promise<void>;
  isSessionExpired: () => Promise<boolean>;
}

const persistAuthSuccess = async (
  accessToken: string,
  refreshToken: string | undefined,
  staff: Staff,
  centre: Centre,
) => {
  const loginAt = Date.now();
  await saveToken(accessToken);
  if (refreshToken) {
    await saveRefreshToken(refreshToken);
  }
  if (centre.center_code) {
    await saveCentreCode(centre.center_code);
  }
  await saveSessionLoginAt(loginAt);
  await saveLastAttendanceDate(getLocalDateKey());

  return {
    token: accessToken,
    refreshToken: refreshToken || null,
    staff,
    centre,
    isAuthenticated: true,
    isLoading: false,
    error: null,
  };
};

const loadProfile = async (accessToken: string) => {
  const response = await apiClient.get(ENDPOINTS.PROFILE, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'X-Lerzo-Silent-Auth': '1',
    },
  });
  return response.data.success ? response.data : null;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  refreshToken: null,
  staff: null,
  centre: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  logoutTimerId: null,

  clearError: () => set({ error: null }),

  isSessionExpired: async () => {
    const loginAt = await getSessionLoginAt();
    if (!loginAt) return false;
    return Date.now() - loginAt >= SESSION_TIMEOUT_MS;
  },

  scheduleAutoLogout: () => {
    const existingTimer = get().logoutTimerId;
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    void getSessionLoginAt().then((loginAt) => {
      if (!loginAt) return;
      const remaining = SESSION_TIMEOUT_MS - (Date.now() - loginAt);
      if (remaining <= 0) {
        void get().logout(SESSION_EXPIRED_MESSAGE);
        return;
      }

      const timerId = setTimeout(async () => {
        await get().logout(SESSION_EXPIRED_MESSAGE);
      }, remaining) as unknown as number;

      set({ logoutTimerId: timerId });
    });
  },

  cancelAutoLogout: () => {
    const timer = get().logoutTimerId;
    if (timer) {
      clearTimeout(timer);
    }
    set({ logoutTimerId: null });
  },

  login: async (email, password) => {
    const LOGIN_FAILURE_MESSAGE = 'User not found';

    set({ isLoading: true, error: null });

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      console.error('[Auth] login failed: invalid email format');
      set({ isLoading: false, error: LOGIN_FAILURE_MESSAGE });
      return false;
    }
    if (!password) {
      console.error('[Auth] login failed: empty password');
      set({ isLoading: false, error: LOGIN_FAILURE_MESSAGE });
      return false;
    }

    try {
      const storedCentreCode = await getCentreCode();
      const payload: Record<string, string> = {
        email: trimmedEmail,
        password,
      };
      if (storedCentreCode) {
        payload.center_code = storedCentreCode.trim().toUpperCase();
      }

      const response = await apiClient.post(ENDPOINTS.LOGIN, payload);

      if (response.data.success) {
        const accessToken = response.data.access_token || response.data.token;
        const { refresh_token: refreshToken, staff, centre } = response.data;

        let resolvedStaff = staff;
        let resolvedCentre = centre;
        try {
          const profile = await loadProfile(accessToken);
          if (profile) {
            resolvedStaff = profile.staff;
            resolvedCentre = profile.centre;
          }
        } catch (profileErr) {
          console.warn('[Auth] profile fetch after login failed, using login payload', profileErr);
        }

        set(await persistAuthSuccess(accessToken, refreshToken, resolvedStaff, resolvedCentre));
        get().scheduleAutoLogout();
        return true;
      }

      console.error('[Auth] login failed:', {
        status: response.status,
        error: response.data?.error,
        data: response.data,
      });
      set({
        error: LOGIN_FAILURE_MESSAGE,
        isLoading: false,
      });
      return false;
    } catch (err: any) {
      const data = err.response?.data;
      console.error('[Auth] login failed:', {
        status: err.response?.status,
        error: data?.error,
        message: err.message,
        isNetworkError: err?.isNetworkError,
        data,
      });

      if (err.response?.status === 403) {
        await clearAuthStorage();
      }

      set({
        error: LOGIN_FAILURE_MESSAGE,
        isLoading: false,
      });
      return false;
    }
  },

  refreshAccessToken: async () => {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) {
      return false;
    }

    try {
      const response = await apiClient.post(
        ENDPOINTS.REFRESH,
        { refresh_token: refreshToken },
        { headers: { 'X-Lerzo-Silent-Auth': '1' } },
      );

      if (response.data.success) {
        const accessToken = response.data.access_token || response.data.token;
        const nextRefresh = response.data.refresh_token || refreshToken;
        await saveToken(accessToken);
        await saveRefreshToken(nextRefresh);
        set({
          token: accessToken,
          refreshToken: nextRefresh,
        });
        return true;
      }
    } catch {
      await clearAuthStorage();
      return false;
    }

    return false;
  },

  logout: async (message?: string) => {
    get().cancelAutoLogout();
    const token = await getToken();
    if (token) {
      try {
        await apiClient.post(
          ENDPOINTS.LOGOUT,
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'X-Lerzo-Silent-Auth': '1',
            },
          },
        );
      } catch {
        // Ignore logout API errors; local session must still clear.
      }
    }

    await clearAuthStorage();
    set({
      token: null,
      refreshToken: null,
      staff: null,
      centre: null,
      isAuthenticated: false,
      error: message || null,
      logoutTimerId: null,
    });
  },

  onAppForeground: async () => {
    if (!get().isAuthenticated) return;

    if (await get().isSessionExpired()) {
      await get().logout(SESSION_EXPIRED_MESSAGE);
      return;
    }

    const today = getLocalDateKey();
    const lastDate = await getLastAttendanceDate();
    if (lastDate === today) return;

    await clearSessionAttendanceCache();
    await saveLastAttendanceDate(today);

    const token = get().token || (await getToken());
    if (!token) return;

    try {
      const profile = await loadProfile(token);
      if (profile) {
        set({
          staff: profile.staff,
          centre: profile.centre,
        });
        if (profile.centre?.center_code) {
          await saveCentreCode(profile.centre.center_code);
        }
      }
    } catch {
      // Keep existing profile if background refresh fails.
    }
  },

  restoreSession: async () => {
    set({ isLoading: true });
    try {
      if (await get().isSessionExpired()) {
        await clearAuthStorage();
        set({
          isLoading: false,
          isAuthenticated: false,
          error: SESSION_EXPIRED_MESSAGE,
        });
        return;
      }

      let token = await getToken();
      const refreshToken = await getRefreshToken();

      if (token) {
        try {
          const profile = await loadProfile(token);
          if (profile) {
            set({
              token,
              refreshToken,
              staff: profile.staff,
              centre: profile.centre,
              isAuthenticated: true,
              isLoading: false,
              error: null,
            });
            if (profile.centre?.center_code) {
              await saveCentreCode(profile.centre.center_code);
            }
            await saveLastAttendanceDate(getLocalDateKey());
            get().scheduleAutoLogout();
            return;
          }
        } catch (err: any) {
          const status = err.response?.status;
          if (status === 401 || status === 403) {
            await clearAuthStorage();
            set({
              isLoading: false,
              isAuthenticated: false,
              error: status === 403 ? SESSION_EXPIRED_MESSAGE : null,
            });
            return;
          }
        }
      }

      if (refreshToken) {
        const refreshed = await get().refreshAccessToken();
        if (refreshed) {
          token = await getToken();
          if (token) {
            try {
              const profile = await loadProfile(token);
              if (profile) {
                set({
                  token,
                  refreshToken: (await getRefreshToken()) || refreshToken,
                  staff: profile.staff,
                  centre: profile.centre,
                  isAuthenticated: true,
                  isLoading: false,
                  error: null,
                });
                if (profile.centre?.center_code) {
                  await saveCentreCode(profile.centre.center_code);
                }
                await saveLastAttendanceDate(getLocalDateKey());
                get().scheduleAutoLogout();
                return;
              }
            } catch {
              await clearAuthStorage();
            }
          }
        }
      }
    } catch {
      await clearAuthStorage();
    }
    set({ isLoading: false, isAuthenticated: false, error: null });
  },
}));
