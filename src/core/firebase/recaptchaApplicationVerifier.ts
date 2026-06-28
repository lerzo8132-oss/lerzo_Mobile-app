import type { ApplicationVerifier } from '@firebase/auth';
import type { FirebaseRecaptchaVerifierModalRef } from './FirebaseRecaptchaVerifierModal';

const VERIFY_TIMEOUT_MS = 45000;

export class RecaptchaApplicationVerifier implements ApplicationVerifier {
  readonly type = 'recaptcha';

  constructor(private getVerifier: () => FirebaseRecaptchaVerifierModalRef | null) {}

  /** Required by Firebase Auth SDK (ApplicationVerifierInternal). */
  _reset(): void {
    const verifier = this.getVerifier();
    if (!verifier) return;
    requestAnimationFrame(() => verifier._reset());
  }

  async verify(): Promise<string> {
    const verifier = this.getVerifier();
    if (!verifier) {
      throw new Error('OTP service is not ready. Please wait a moment and try again.');
    }

    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('OTP request timed out. Please try again.'));
      }, VERIFY_TIMEOUT_MS);

      verifier
        .verify()
        .then((token) => {
          clearTimeout(timer);
          resolve(token);
        })
        .catch((error) => {
          clearTimeout(timer);
          reject(error);
        });
    });
  }
}
