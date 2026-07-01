/**
 * Firebase client utilities (config + auth helpers).
 * Staff mobile login uses email/password via /login — phone OTP auth is not used.
 */
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  initializeAuth,
  getReactNativePersistence,
  getAuth,
  signInWithPhoneNumber,
  PhoneAuthProvider,
  signInWithCredential,
  type Auth,
  type ApplicationVerifier,
  type ConfirmationResult,
} from '@firebase/auth';
import { MOBILE_CONFIG_URL } from '../../config/api';
import { formatFirebaseAuthError } from './firebaseAuthErrors';

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  measurementId?: string;
}

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let cachedConfig: FirebaseClientConfig | null = null;
let configPromise: Promise<FirebaseClientConfig> | null = null;

export async function fetchFirebaseConfig(): Promise<FirebaseClientConfig> {
  if (cachedConfig) {
    return cachedConfig;
  }

  const response = await axios.get(MOBILE_CONFIG_URL, { timeout: 15000 });
  const firebase = response.data?.config?.firebase;
  if (!firebase?.apiKey || !firebase?.projectId) {
    throw new Error('Firebase is not configured on the server.');
  }

  cachedConfig = {
    ...firebase,
    authDomain:
      firebase.authDomain ||
      `${firebase.projectId}.firebaseapp.com`,
  } as FirebaseClientConfig;

  if (__DEV__) {
    console.log('[OTP] Firebase config loaded', {
      projectId: cachedConfig.projectId,
      authDomain: cachedConfig.authDomain,
    });
  }

  return cachedConfig;
}

export async function ensureFirebaseAuth(): Promise<Auth> {
  if (firebaseAuth) {
    return firebaseAuth;
  }

  if (!configPromise) {
    configPromise = fetchFirebaseConfig();
  }

  const config = await configPromise;
  if (!getApps().length) {
    firebaseApp = initializeApp(config);
  } else {
    firebaseApp = getApps()[0]!;
  }

  try {
    firebaseAuth = initializeAuth(firebaseApp, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
    if (__DEV__) {
      console.log('[OTP] initializeAuth OK (AsyncStorage persistence)');
    }
  } catch (error: any) {
    if (error?.code === 'auth/already-initialized') {
      firebaseAuth = getAuth(firebaseApp);
      if (__DEV__) {
        console.log('[OTP] Firebase auth already initialized');
      }
    } else {
      console.error('[OTP] initializeAuth failed:', error);
      throw error;
    }
  }

  return firebaseAuth;
}

export async function sendPhoneOtp(
  fullPhoneNumber: string,
  appVerifier: ApplicationVerifier,
): Promise<ConfirmationResult> {
  const auth = await ensureFirebaseAuth();

  try {
    if (__DEV__) {
      console.log('[OTP] signInWithPhoneNumber →', fullPhoneNumber);
    }
    const result = await signInWithPhoneNumber(auth, fullPhoneNumber, appVerifier);
    if (__DEV__) {
      console.log('[OTP] signInWithPhoneNumber success');
    }
    return result;
  } catch (error) {
    console.error('[OTP] signInWithPhoneNumber failed:', error);
    const friendly = formatFirebaseAuthError(error);
    throw Object.assign(new Error(friendly), { code: (error as any)?.code });
  }
}

export async function verifyPhoneOtp(
  confirmation: ConfirmationResult,
  otpCode: string,
): Promise<string> {
  const credential = await confirmation.confirm(otpCode.trim());
  return credential.user.getIdToken(true);
}

export async function verifyPhoneOtpWithVerificationId(
  verificationId: string,
  otpCode: string,
): Promise<string> {
  const auth = await ensureFirebaseAuth();
  const credential = PhoneAuthProvider.credential(verificationId, otpCode.trim());
  const result = await signInWithCredential(auth, credential);
  return result.user.getIdToken(true);
}

export type { ApplicationVerifier, ConfirmationResult };
