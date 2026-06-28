import type { Persistence } from '@firebase/auth';

declare module '@firebase/auth' {
  export function getReactNativePersistence(storage: unknown): Persistence;

  export interface ApplicationVerifierInternal extends ApplicationVerifier {
    _reset(): void;
  }
}

declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: unknown): Persistence;
}
