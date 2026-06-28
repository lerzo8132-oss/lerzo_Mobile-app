/**
 * ============================================================
 * LERZO STAFF — Centralized API Configuration
 * ============================================================
 * Single source of truth for all API settings.
 * All network calls in the app MUST import from this file.
 * ============================================================
 */

// ── Server Configuration ─────────────────────────────────────
export const API_BASE_URL = 'https://app.lerzo.com/api/staff';
export const MOBILE_API_BASE = 'https://app.lerzo.com/api/mobile';
export const MOBILE_CONFIG_URL = `${MOBILE_API_BASE}/config`;

console.log('[API CONFIG]');
console.log('Environment = production');
console.log('[API CONFIG] API_BASE_URL:', API_BASE_URL);

// ── Health check endpoint (no auth required) ─────────────────
export const HEALTH_URL = `${API_BASE_URL}/health`;

// ── API Endpoint Map ─────────────────────────────────────────
export const ENDPOINTS = {
  HEALTH: '/health',

  LOGIN: '/login',
  SEND_OTP_START: '/auth/send-otp-or-start',
  FIREBASE_PHONE_LOGIN: '/auth/firebase-phone-login',
  REFRESH: '/auth/refresh',
  LOGOUT: '/auth/logout',

  PROFILE: '/profile',

  ATTENDANCE_SUMMARY: '/attendance/summary',
  ATTENDANCE_REPORTS: '/attendance/reports',

  CHECK_IN: '/attendance/check-in',

  CHECK_OUT: '/attendance/check-out',

  BATCHES: '/batches',

  STUDENTS: (batchId: number) =>
    `/batches/${batchId}/students`,

  SUBMIT_ATTENDANCE: (batchId: number) =>
    `/batches/${batchId}/attendance`,

  LEAVE_APPLY: '/leave/apply',

  LEAVE_HISTORY: '/leave/history',
  REQUEST_REATTENDANCE: (attendanceId: number) => `/attendance/${attendanceId}/request-reattendance`,
} as const;

// ── Timeout ──────────────────────────────────────────────────
export const REQUEST_TIMEOUT_MS = 15000;

export const HEALTH_CHECK_TIMEOUT_MS = 5000;
