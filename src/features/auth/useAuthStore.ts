import { create } from 'zustand';
import { apiClient } from '../../core/network/apiClient';
import { ENDPOINTS } from '../../config/api';
import { formatStaffRegistrationError } from '../../core/firebase/firebaseAuthErrors';
import {
  saveToken,
  getToken,
  saveRefreshToken,
  getRefreshToken,
  clearAuthStorage,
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

export interface CentreOption {
  center_code: string;
  center_name: string;
  staff_id: number;
}

export type LoginResult = 'success' | 'centre_required' | 'failed';

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  staff: Staff | null;
  centre: Centre | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  logoutTimerId: number | null;
  pendingCentres: CentreOption[];
  checkPhoneRegistration: (mobile: string) => Promise<{
    ok: boolean;
    requiresCentreSelection: boolean;
    centres: CentreOption[];
    error?: string;
  }>;
  loginWithPhone: (
    firebaseIdToken: string,
    mobile: string,
    centerCode?: string,
  ) => Promise<LoginResult>;
  refreshAccessToken: () => Promise<boolean>;
  logout: (message?: string) => Promise<void>;
  restoreSession: () => Promise<void>;
  scheduleAutoLogout: () => void;
  cancelAutoLogout: () => void;
  clearError: () => void;
  clearPendingCentres: () => void;
}

const persistAuthSuccess = async (
  accessToken: string,
  refreshToken: string | undefined,
  staff: Staff,
  centre: Centre,
) => {
  await saveToken(accessToken);
  if (refreshToken) {
    await saveRefreshToken(refreshToken);
  }
  return {
    token: accessToken,
    refreshToken: refreshToken || null,
    staff,
    centre,
    isAuthenticated: true,
    isLoading: false,
    error: null,
    pendingCentres: [],
  };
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
  pendingCentres: [],

  clearError: () => set({ error: null }),
  clearPendingCentres: () => set({ pendingCentres: [] }),

  scheduleAutoLogout: () => {
    const existingTimer = get().logoutTimerId;
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    const now = new Date();
    const utcTime = now.getTime() + now.getTimezoneOffset() * 60000;
    const istTime = new Date(utcTime + 330 * 60000);
    const nextLogout = new Date(istTime);
    nextLogout.setHours(23, 0, 0, 0);
    if (nextLogout <= istTime) {
      nextLogout.setDate(nextLogout.getDate() + 1);
    }

    const delay = nextLogout.getTime() - istTime.getTime();
    const timerId = setTimeout(async () => {
      await get().logout('Session expired. Please login again.');
    }, delay) as unknown as number;

    set({ logoutTimerId: timerId });
  },

  cancelAutoLogout: () => {
    const timer = get().logoutTimerId;
    if (timer) {
      clearTimeout(timer);
    }
    set({ logoutTimerId: null });
  },

  checkPhoneRegistration: async (mobile) => {
    try {
      const response = await apiClient.post(
        ENDPOINTS.SEND_OTP_START,
        { mobile },
        { headers: { 'X-Lerzo-Silent-Auth': '1' } },
      );
      if (response.data.success) {
        return {
          ok: true,
          requiresCentreSelection: !!response.data.requires_centre_selection,
          centres: response.data.centres || [],
        };
      }
      return {
        ok: false,
        requiresCentreSelection: false,
        centres: [],
        error: response.data.error || 'Unable to verify mobile number.',
      };
    } catch (err: any) {
      const apiError = err.response?.data?.error;
      const status = err.response?.status;

      if (status === 403 && apiError) {
        return {
          ok: false,
          requiresCentreSelection: false,
          centres: [],
          error: apiError,
        };
      }

      if (status === 404 && apiError) {
        return {
          ok: false,
          requiresCentreSelection: false,
          centres: [],
          error: formatStaffRegistrationError(apiError),
        };
      }

      // Route missing on older backend — allow OTP; login API validates after OTP.
      if (status === 404 && !apiError) {
        return {
          ok: true,
          requiresCentreSelection: false,
          centres: [],
        };
      }

      if (err?.isNetworkError) {
        return {
          ok: true,
          requiresCentreSelection: false,
          centres: [],
        };
      }

      return {
        ok: false,
        requiresCentreSelection: false,
        centres: [],
        error: formatStaffRegistrationError(apiError) || 'Unable to verify mobile number.',
      };
    }
  },

  loginWithPhone: async (firebaseIdToken, mobile, centerCode) => {
    set({ isLoading: true, error: null });

    try {
      const payload: Record<string, string> = {
        firebase_id_token: firebaseIdToken,
        mobile,
      };
      if (centerCode) {
        payload.center_code = centerCode.trim().toUpperCase();
      }

      const response = await apiClient.post(ENDPOINTS.FIREBASE_PHONE_LOGIN, payload);

      if (response.data.success) {
        const accessToken = response.data.access_token || response.data.token;
        const { refresh_token: refreshToken, staff, centre } = response.data;

        let resolvedStaff = staff;
        let resolvedCentre = centre;
        try {
          const profileRes = await apiClient.get(ENDPOINTS.PROFILE, {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
          if (profileRes.data.success) {
            resolvedStaff = profileRes.data.staff;
            resolvedCentre = profileRes.data.centre;
          }
        } catch (profileErr) {
          console.warn('[OTP] profile fetch after login failed, using login payload', profileErr);
        }

        set(await persistAuthSuccess(accessToken, refreshToken, resolvedStaff, resolvedCentre));
        get().scheduleAutoLogout();
        return 'success';
      }

      set({
        error: response.data.error || 'Login failed',
        isLoading: false,
      });
      return 'failed';
    } catch (err: any) {
      const data = err.response?.data;

      if (data?.requires_centre_selection && Array.isArray(data.centres)) {
        set({
          pendingCentres: data.centres,
          isLoading: false,
          error: data.error || 'Select your centre to continue.',
        });
        return 'centre_required';
      }

      const errMsg =
        data?.error ||
        (err?.isNetworkError
          ? 'Cannot connect to server.\nCheck your internet connection and try again.'
          : err.message || 'An unexpected error occurred. Please try again.');

      if (err.response?.status === 403) {
        await clearAuthStorage();
      }

      set({
        error: errMsg,
        isLoading: false,
      });
      return 'failed';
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
    const timer = get().logoutTimerId;
    if (timer) {
      clearTimeout(timer);
    }
    set({
      token: null,
      refreshToken: null,
      staff: null,
      centre: null,
      isAuthenticated: false,
      error: message || null,
      logoutTimerId: null,
      pendingCentres: [],
    });
  },

  restoreSession: async () => {
    set({ isLoading: true });
    try {
      let token = await getToken();
      const refreshToken = await getRefreshToken();

      const loadProfile = async (accessToken: string) => {
        const response = await apiClient.get(ENDPOINTS.PROFILE, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'X-Lerzo-Silent-Auth': '1',
          },
        });
        return response.data.success ? response.data : null;
      };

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
              error: null,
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
