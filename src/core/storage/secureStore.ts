import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'lerzo_staff_jwt_token';
const REFRESH_TOKEN_KEY = 'lerzo_staff_refresh_token';
const CENTRE_CODE_KEY = 'lerzo_staff_centre_code';
const SESSION_LOGIN_AT_KEY = 'lerzo_staff_session_login_at';
const LAST_ATTENDANCE_DATE_KEY = 'lerzo_staff_last_attendance_date';

export const SESSION_TIMEOUT_MS = 8 * 60 * 60 * 1000;

export const saveToken = async (token: string): Promise<void> => {
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch (error) {
    console.error('Failed to save secure token:', error);
  }
};

export const getToken = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch (error) {
    console.error('Failed to get secure token:', error);
    return null;
  }
};

export const deleteToken = async (): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch (error) {
    console.error('Failed to delete secure token:', error);
  }
};

export const saveRefreshToken = async (token: string): Promise<void> => {
  try {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
  } catch (error) {
    console.error('Failed to save refresh token:', error);
  }
};

export const getRefreshToken = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  } catch (error) {
    console.error('Failed to get refresh token:', error);
    return null;
  }
};

export const deleteRefreshToken = async (): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  } catch (error) {
    console.error('Failed to delete refresh token:', error);
  }
};

export const saveCentreCode = async (code: string): Promise<void> => {
  try {
    await SecureStore.setItemAsync(CENTRE_CODE_KEY, code);
  } catch (error) {
    console.error('Failed to save centre code:', error);
  }
};

export const getCentreCode = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(CENTRE_CODE_KEY);
  } catch (error) {
    console.error('Failed to get centre code:', error);
    return null;
  }
};

export const deleteCentreCode = async (): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(CENTRE_CODE_KEY);
  } catch (error) {
    console.error('Failed to delete centre code:', error);
  }
};

export const saveSessionLoginAt = async (timestampMs: number): Promise<void> => {
  try {
    await SecureStore.setItemAsync(SESSION_LOGIN_AT_KEY, String(timestampMs));
  } catch (error) {
    console.error('Failed to save session login time:', error);
  }
};

export const getSessionLoginAt = async (): Promise<number | null> => {
  try {
    const value = await SecureStore.getItemAsync(SESSION_LOGIN_AT_KEY);
    if (!value) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  } catch (error) {
    console.error('Failed to get session login time:', error);
    return null;
  }
};

export const deleteSessionLoginAt = async (): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(SESSION_LOGIN_AT_KEY);
  } catch (error) {
    console.error('Failed to delete session login time:', error);
  }
};

export const saveLastAttendanceDate = async (dateKey: string): Promise<void> => {
  try {
    await SecureStore.setItemAsync(LAST_ATTENDANCE_DATE_KEY, dateKey);
  } catch (error) {
    console.error('Failed to save last attendance date:', error);
  }
};

export const getLastAttendanceDate = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(LAST_ATTENDANCE_DATE_KEY);
  } catch (error) {
    console.error('Failed to get last attendance date:', error);
    return null;
  }
};

export const deleteLastAttendanceDate = async (): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(LAST_ATTENDANCE_DATE_KEY);
  } catch (error) {
    console.error('Failed to delete last attendance date:', error);
  }
};

export const getLocalDateKey = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const clearSessionAttendanceCache = async (): Promise<void> => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const attendanceKeys = keys.filter(
      (key) => key.startsWith('students_batch_') || key === 'lerzo_offline_attendance_queue',
    );
    if (attendanceKeys.length) {
      await AsyncStorage.multiRemove(attendanceKeys);
    }
  } catch (error) {
    console.error('Failed to clear attendance cache:', error);
  }
};

export const clearAuthStorage = async (): Promise<void> => {
  await Promise.all([
    deleteToken(),
    deleteRefreshToken(),
    deleteCentreCode(),
    deleteSessionLoginAt(),
    deleteLastAttendanceDate(),
    clearSessionAttendanceCache(),
  ]);
};
