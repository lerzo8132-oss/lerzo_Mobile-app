import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  Modal,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FirebaseRecaptchaVerifierModal } from '../../../core/firebase/FirebaseRecaptchaVerifierModal';
import type { FirebaseRecaptchaVerifierModalRef } from '../../../core/firebase/FirebaseRecaptchaVerifierModal';
import type { ConfirmationResult } from '@firebase/auth';
import { useAuthStore, CentreOption } from '../useAuthStore';
import { ensureFirebaseAuth, fetchFirebaseConfig, sendPhoneOtp } from '../../../core/firebase/firebaseAuth';
import type { FirebaseClientConfig } from '../../../core/firebase/firebaseAuth';
import { RecaptchaApplicationVerifier } from '../../../core/firebase/recaptchaApplicationVerifier';
import { formatFirebaseAuthError } from '../../../core/firebase/firebaseAuthErrors';
import { Colors, Font, Radius, Spacing, Shadow } from '../../../theme';

const RESEND_SECONDS = 60;

const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)' },
  { code: '+1', label: 'United States (+1)' },
  { code: '+44', label: 'United Kingdom (+44)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+65', label: 'Singapore (+65)' },
  { code: '+61', label: 'Australia (+61)' },
];

type Step = 'phone' | 'centre' | 'otp';

export const PhoneLoginScreen = () => {
  const [step, setStep] = useState<Step>('phone');
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [centerCode, setCenterCode] = useState('');
  const [otp, setOtp] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [firebaseConfig, setFirebaseConfig] = useState<FirebaseClientConfig | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [centreOptions, setCentreOptions] = useState<CentreOption[]>([]);
  const [firebaseIdToken, setFirebaseIdToken] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const recaptchaVerifier = useRef<FirebaseRecaptchaVerifierModalRef>(null);
  const recaptchaAppVerifier = useRef(
    new RecaptchaApplicationVerifier(() => recaptchaVerifier.current),
  );
  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const isSubmitting = useRef(false);

  const {
    checkPhoneRegistration,
    loginWithPhone,
    isLoading,
    error,
    clearError,
    pendingCentres,
  } = useAuthStore();

  useEffect(() => {
    fetchFirebaseConfig()
      .then((config) => {
        setFirebaseConfig(config);
        return ensureFirebaseAuth();
      })
      .then(() => setFirebaseReady(true))
      .catch((err) => {
        console.error('[OTP] Firebase init failed:', err);
        setLocalError(err.message || 'Failed to initialize Firebase.');
      });
  }, []);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setTimeout(() => setResendSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendSeconds]);

  const displayError = localError || error;

  const clearAllErrors = () => {
    setLocalError(null);
    setStatusMessage(null);
    clearError();
  };

  const buildFullPhoneNumber = () => {
    const digits = phoneNumber.replace(/\D/g, '');
    return `${countryCode}${digits}`;
  };

  const handleSendOtp = async (): Promise<boolean> => {
    if (sendingOtp || isLoading || !firebaseReady) {
      return false;
    }

    setSendingOtp(true);
    setStatusMessage('Sending OTP to your mobile…');
    clearAllErrors();

    try {
      const fullPhone = buildFullPhoneNumber();
      if (!recaptchaVerifier.current) {
        throw new Error('OTP service is not ready. Please wait and try again.');
      }

      confirmationRef.current = await sendPhoneOtp(
        fullPhone,
        recaptchaAppVerifier.current,
      );
      setStep('otp');
      setOtp('');
      setResendSeconds(RESEND_SECONDS);
      setStatusMessage(null);
      return true;
    } catch (err: any) {
      console.error('[OTP] sendPhoneOtp failed:', err?.code || err?.message || err);
      setLocalError(formatFirebaseAuthError(err));
      setStatusMessage(null);
      return false;
    } finally {
      setSendingOtp(false);
    }
  };

  const handleContinuePhone = async () => {
    if (sendingOtp || isLoading) return;

    const digits = phoneNumber.replace(/\D/g, '');
    if (digits.length < 10) {
      setLocalError('Enter a valid 10-digit mobile number.');
      return;
    }

    if (!firebaseReady) {
      setLocalError('Firebase is still loading. Please wait a moment.');
      return;
    }

    clearAllErrors();
    setStatusMessage('Checking mobile number…');

    try {
      const fullPhone = buildFullPhoneNumber();
      const check = await checkPhoneRegistration(fullPhone);
      if (!check.ok) {
        setLocalError(check.error || 'Mobile number not registered.');
        setStatusMessage(null);
        return;
      }

      if (check.requiresCentreSelection) {
        setCentreOptions(check.centres);
        setStep('centre');
        setStatusMessage(null);
        return;
      }

      await handleSendOtp();
    } catch (err: any) {
      console.error('[OTP] handleContinuePhone failed:', err);
      setLocalError(err?.message || 'Unable to continue. Please try again.');
      setStatusMessage(null);
    }
  };

  const handleCentreContinue = async () => {
    if (!centerCode.trim()) {
      setLocalError('Enter your centre code.');
      return;
    }
    await handleSendOtp();
  };

  const completeLogin = async (token: string) => {
    const fullPhone = buildFullPhoneNumber();
    const result = await loginWithPhone(token, fullPhone, centerCode || undefined);
    if (result === 'centre_required') {
      setFirebaseIdToken(token);
      setCentreOptions(pendingCentres.length ? pendingCentres : centreOptions);
      setStep('centre');
      return;
    }
    if (result === 'failed' && firebaseIdToken) {
      setFirebaseIdToken(null);
    }
  };

  const handleRetryLoginWithCentre = async () => {
    if (!firebaseIdToken) {
      setLocalError('OTP session expired. Please request a new OTP.');
      setStep('phone');
      return;
    }
    if (!centerCode.trim()) {
      setLocalError('Enter your centre code.');
      return;
    }
    isSubmitting.current = true;
    clearAllErrors();
    try {
      await completeLogin(firebaseIdToken);
    } finally {
      isSubmitting.current = false;
    }
  };

  const handleVerifyOtp = async () => {
    if (isSubmitting.current || isLoading) return;

    if (!otp.trim() || otp.trim().length < 6) {
      setLocalError('Enter the 6-digit OTP.');
      return;
    }

    const confirmation = confirmationRef.current;
    if (!confirmation) {
      setLocalError('OTP session expired. Please request a new OTP.');
      setStep('phone');
      return;
    }

    isSubmitting.current = true;
    clearAllErrors();

    try {
      const credential = await confirmation.confirm(otp.trim());
      const token = await credential.user.getIdToken(true);
      setFirebaseIdToken(token);
      await completeLogin(token);
    } catch (err: any) {
      console.error('[OTP] verify OTP failed:', err?.response?.data || err?.message || err);
      const message =
        err?.response?.data?.error ||
        formatFirebaseAuthError(err);
      setLocalError(String(message));
    } finally {
      isSubmitting.current = false;
    }
  };

  const handleResendOtp = async () => {
    if (resendSeconds > 0 || isSubmitting.current || isLoading) return;
    setStep('phone');
    confirmationRef.current = null;
    await handleSendOtp();
  };

  const handleChangeNumber = () => {
    clearAllErrors();
    setStep('phone');
    setOtp('');
    setCenterCode('');
    setCentreOptions([]);
    setFirebaseIdToken(null);
    confirmationRef.current = null;
    setResendSeconds(0);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <FirebaseRecaptchaVerifierModal
        ref={recaptchaVerifier}
        firebaseConfig={firebaseConfig || undefined}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          <View style={styles.cardContainer}>
            <View style={styles.headerContainer}>
              <Image source={require('../../../../assets/images/lerzo_logo.png')} style={styles.loginLogo} />
              <Text style={styles.title}>Lerzo</Text>
              <Text style={styles.subtitle}>Login with Mobile OTP</Text>
            </View>

            {displayError && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{displayError}</Text>
                <TouchableOpacity onPress={clearAllErrors} style={styles.closeErrorButton}>
                  <Text style={styles.closeErrorText}>✕</Text>
                </TouchableOpacity>
              </View>
            )}

            {statusMessage && !displayError && (
              <View style={styles.statusContainer}>
                <ActivityIndicator size="small" color={Colors.primary} />
                <Text style={styles.statusText}>{statusMessage}</Text>
              </View>
            )}

            {step === 'phone' ? (
              <View style={styles.formContainer}>
                <View style={styles.inputWrapper}>
                  <Text style={styles.label}>Mobile Number</Text>
                  <View style={styles.phoneRow}>
                    <TouchableOpacity
                      style={styles.countryCodeButton}
                      onPress={() => setShowCountryPicker(true)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.countryCodeText}>{countryCode}</Text>
                    </TouchableOpacity>
                    <TextInput
                      style={[styles.input, styles.phoneInput]}
                      placeholder="9876543210"
                      placeholderTextColor={Colors.textTertiary}
                      keyboardType="phone-pad"
                      value={phoneNumber}
                      onChangeText={(text) => {
                        setPhoneNumber(text.replace(/[^\d]/g, ''));
                        if (displayError) clearAllErrors();
                      }}
                      maxLength={15}
                    />
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.button, (isLoading || sendingOtp || !firebaseReady) && styles.buttonDisabled]}
                  onPress={handleContinuePhone}
                  disabled={isLoading || sendingOtp || !firebaseReady}
                  activeOpacity={0.8}
                >
                  {isLoading || sendingOtp ? (
                    <ActivityIndicator color={Colors.white} size="small" />
                  ) : (
                    <Text style={styles.buttonText}>Continue</Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : step === 'centre' ? (
              <View style={styles.formContainer}>
                <Text style={styles.otpHint}>
                  This mobile number is linked to multiple centres. Enter your centre code to continue.
                </Text>

                {centreOptions.length > 0 && (
                  <View style={styles.centreList}>
                    {centreOptions.map((item) => (
                      <TouchableOpacity
                        key={`${item.center_code}-${item.staff_id}`}
                        style={[
                          styles.centreOption,
                          centerCode === item.center_code && styles.centreOptionActive,
                        ]}
                        onPress={() => setCenterCode(item.center_code)}
                      >
                        <Text style={styles.centreOptionCode}>{item.center_code}</Text>
                        <Text style={styles.centreOptionName}>{item.center_name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <View style={styles.inputWrapper}>
                  <Text style={styles.label}>Centre Code</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="LZ7P2Q"
                    placeholderTextColor={Colors.textTertiary}
                    autoCapitalize="characters"
                    value={centerCode}
                    onChangeText={(text) => {
                      setCenterCode(text.toUpperCase());
                      if (displayError) clearAllErrors();
                    }}
                  />
                </View>

                <TouchableOpacity
                  style={[styles.button, (isLoading || sendingOtp) && styles.buttonDisabled]}
                  onPress={firebaseIdToken ? handleRetryLoginWithCentre : handleCentreContinue}
                  disabled={isLoading || sendingOtp}
                  activeOpacity={0.8}
                >
                  {isLoading || sendingOtp ? (
                    <ActivityIndicator color={Colors.white} size="small" />
                  ) : (
                    <Text style={styles.buttonText}>
                      {firebaseIdToken ? 'Continue Login' : 'Send OTP'}
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity onPress={handleChangeNumber} disabled={isLoading}>
                  <Text style={[styles.linkText, { textAlign: 'center' }]}>Change number</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.formContainer}>
                <Text style={styles.otpHint}>
                  OTP sent to {countryCode} {phoneNumber}
                </Text>

                <View style={styles.inputWrapper}>
                  <Text style={styles.label}>Enter OTP</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="6-digit code"
                    placeholderTextColor={Colors.textTertiary}
                    keyboardType="number-pad"
                    value={otp}
                    onChangeText={(text) => {
                      setOtp(text.replace(/[^\d]/g, '').slice(0, 6));
                      if (displayError) clearAllErrors();
                    }}
                    maxLength={6}
                  />
                </View>

                <TouchableOpacity
                  style={[styles.button, isLoading && styles.buttonDisabled]}
                  onPress={handleVerifyOtp}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  {isLoading ? (
                    <ActivityIndicator color={Colors.white} size="small" />
                  ) : (
                    <Text style={styles.buttonText}>Verify & Login</Text>
                  )}
                </TouchableOpacity>

                <View style={styles.secondaryActions}>
                  <TouchableOpacity onPress={handleChangeNumber} disabled={isLoading}>
                    <Text style={styles.linkText}>Change number</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleResendOtp}
                    disabled={isLoading || resendSeconds > 0}
                  >
                    <Text style={[styles.linkText, resendSeconds > 0 && styles.linkTextMuted]}>
                      {resendSeconds > 0 ? `Resend OTP in ${resendSeconds}s` : 'Resend OTP'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={showCountryPicker} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowCountryPicker(false)}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Select country code</Text>
            <FlatList
              data={COUNTRY_CODES}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.countryRow}
                  onPress={() => {
                    setCountryCode(item.code);
                    setShowCountryPicker(false);
                  }}
                >
                  <Text style={styles.countryRowText}>{item.label}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  cardContainer: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadow.card,
  },
  headerContainer: {
    marginBottom: 32,
    alignItems: 'center',
  },
  title: {
    fontSize: Font.size['3xl'],
    fontWeight: Font.weight.black,
    color: Colors.primary,
    fontFamily: Font.family,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  loginLogo: {
    width: 76,
    height: 76,
    marginBottom: 16,
    resizeMode: 'contain',
  },
  subtitle: {
    fontSize: Font.size.base,
    color: Colors.textSecondary,
    fontFamily: Font.family,
    textAlign: 'center',
    lineHeight: 22,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.absentBg,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
    padding: 16,
    borderRadius: Radius.md,
    marginBottom: 24,
  },
  errorText: {
    color: Colors.absentText,
    flex: 1,
    fontSize: Font.size.md,
    fontWeight: '600',
    fontFamily: Font.family,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
    padding: 14,
    borderRadius: Radius.md,
    marginBottom: 24,
  },
  statusText: {
    color: Colors.primary,
    flex: 1,
    fontSize: Font.size.sm,
    fontWeight: '600',
    fontFamily: Font.family,
  },
  closeErrorButton: {
    marginLeft: 8,
    padding: 4,
  },
  closeErrorText: {
    color: Colors.absentText,
    fontSize: 16,
    fontWeight: '600',
  },
  formContainer: {
    gap: 20,
  },
  inputWrapper: {
    gap: 6,
  },
  label: {
    fontSize: Font.size.sm,
    fontWeight: '700',
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },
  phoneRow: {
    flexDirection: 'row',
    gap: 10,
  },
  countryCodeButton: {
    minWidth: 84,
    height: 52,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  countryCodeText: {
    fontSize: Font.size.base,
    fontWeight: '700',
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },
  input: {
    height: 52,
    backgroundColor: '#F9FAFB',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 16,
    fontSize: Font.size.base,
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },
  phoneInput: {
    flex: 1,
  },
  button: {
    height: 52,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    ...Shadow.strong,
  },
  buttonDisabled: {
    backgroundColor: Colors.primaryMid,
  },
  buttonText: {
    color: Colors.textOnColor,
    fontSize: Font.size.base,
    fontWeight: Font.weight.bold,
    fontFamily: Font.family,
  },
  otpHint: {
    fontSize: Font.size.sm,
    color: Colors.textSecondary,
    fontFamily: Font.family,
    textAlign: 'center',
  },
  secondaryActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  linkText: {
    color: Colors.primary,
    fontSize: Font.size.sm,
    fontWeight: '700',
    fontFamily: Font.family,
  },
  linkTextMuted: {
    color: Colors.textTertiary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    maxHeight: '70%',
  },
  modalTitle: {
    fontSize: Font.size.lg,
    fontWeight: Font.weight.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
    fontFamily: Font.family,
  },
  countryRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  countryRowText: {
    fontSize: Font.size.base,
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },
  centreList: {
    gap: 8,
  },
  centreOption: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 12,
    backgroundColor: '#F9FAFB',
  },
  centreOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  centreOptionCode: {
    fontSize: Font.size.sm,
    fontWeight: '800',
    color: Colors.primary,
    fontFamily: Font.family,
  },
  centreOptionName: {
    fontSize: Font.size.sm,
    color: Colors.textSecondary,
    marginTop: 4,
    fontFamily: Font.family,
  },
});
