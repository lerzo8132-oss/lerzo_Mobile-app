const FIREBASE_AUTH_MESSAGES: Record<string, string> = {
  'auth/billing-not-enabled':
    'Firebase Phone Auth requires Blaze billing on your Firebase project. For testing without SMS, add your number under Firebase Console → Authentication → Sign-in method → Phone → Phone numbers for testing.',
  'auth/invalid-verification-code':
    'Incorrect OTP. Double-check the code. If this is a Firebase test number, use the fixed test code configured in Firebase Console.',
  'auth/code-expired':
    'OTP expired. Tap Resend OTP and enter the new code within a few minutes.',
  'auth/too-many-requests':
    'Too many attempts. Please wait a few minutes before trying again.',
  'auth/invalid-phone-number':
    'Invalid phone number format. Enter a valid 10-digit mobile number.',
  'auth/captcha-check-failed':
    'Could not send OTP automatically. Check your internet connection and try again.',
  'auth/quota-exceeded':
    'SMS quota exceeded for today. Contact your administrator or use a Firebase test number.',
  'auth/user-disabled':
    'This account has been disabled. Contact your centre admin.',
  'auth/operation-not-allowed':
    'Phone sign-in is not enabled in Firebase. Contact your administrator.',
};

export function formatFirebaseAuthError(error: unknown): string {
  const err = error as { code?: string; message?: string };
  const code = err?.code || '';
  if (code && FIREBASE_AUTH_MESSAGES[code]) {
    return FIREBASE_AUTH_MESSAGES[code];
  }
  if (code.startsWith('auth/')) {
    return err.message || 'Authentication failed. Please try again.';
  }
  return err?.message || 'Something went wrong. Please try again.';
}

export function formatStaffRegistrationError(error?: string): string {
  if (!error) {
    return 'Unable to verify mobile number.';
  }
  if (error.toLowerCase().includes('not registered')) {
    return 'This mobile number is not registered. Ask your centre admin to add you under Staff Management with this exact phone number.';
  }
  return error;
}
