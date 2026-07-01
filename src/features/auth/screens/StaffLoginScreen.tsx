import React, { useState, useRef } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../useAuthStore';
import { Colors, Font, Radius, Spacing, Shadow } from '../../../theme';

export const StaffLoginScreen = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const isSubmitting = useRef(false);

  const { login, isLoading, error, clearError } = useAuthStore();

  const handleLogin = async () => {
    if (isSubmitting.current || isLoading) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      return;
    }
    if (!password) {
      return;
    }

    isSubmitting.current = true;
    clearError();
    try {
      await login(trimmedEmail, password);
    } finally {
      isSubmitting.current = false;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          <View style={styles.cardContainer}>
            <View style={styles.headerContainer}>
              <Image source={require('../../../../assets/images/lerzo_logo.png')} style={styles.loginLogo} />
              <Text style={styles.title}>Lerzo</Text>
              <Text style={styles.subtitle}>Staff Login</Text>
            </View>

            {error ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity onPress={clearError} style={styles.closeErrorButton}>
                  <Text style={styles.closeErrorText}>✕</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            <View style={styles.formContainer}>
              <View style={styles.inputWrapper}>
                <Text style={styles.label}>Staff Email</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="name@example.com"
                  placeholderTextColor={Colors.textTertiary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="username"
                  autoComplete="email"
                  editable={!isLoading}
                />
              </View>

              <View style={styles.inputWrapper}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.passwordRow}>
                  <TextInput
                    style={[styles.input, styles.passwordInput]}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Enter your password"
                    placeholderTextColor={Colors.textTertiary}
                    secureTextEntry={!showPassword}
                    textContentType="password"
                    autoComplete="password"
                    editable={!isLoading}
                    onSubmitEditing={() => void handleLogin()}
                  />
                  <TouchableOpacity
                    style={styles.showPasswordBtn}
                    onPress={() => setShowPassword((v) => !v)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.showPasswordText}>{showPassword ? 'Hide' : 'Show'}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.loginButton, isLoading && styles.loginButtonDisabled]}
                onPress={() => void handleLogin()}
                disabled={isLoading}
                activeOpacity={0.85}
              >
                {isLoading ? (
                  <ActivityIndicator color={Colors.white} />
                ) : (
                  <Text style={styles.loginButtonText}>Login</Text>
                )}
              </TouchableOpacity>

              <Text style={styles.helperText}>
                Use the email and password created for you in the Lerzo Admin Staff module.
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    padding: Spacing.lg,
  },
  cardContainer: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.card,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  loginLogo: {
    width: 72,
    height: 72,
    resizeMode: 'contain',
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: Font.size['2xl'],
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },
  subtitle: {
    marginTop: 4,
    fontSize: Font.size.sm,
    color: Colors.textSecondary,
    fontFamily: Font.family,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.absentBg,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
  },
  errorText: {
    flex: 1,
    color: Colors.absentText,
    fontSize: Font.size.sm,
    lineHeight: 20,
    fontFamily: Font.family,
  },
  closeErrorButton: {
    marginLeft: Spacing.sm,
    padding: 4,
  },
  closeErrorText: {
    color: Colors.absentText,
    fontWeight: Font.weight.bold,
  },
  formContainer: {
    gap: Spacing.lg,
  },
  inputWrapper: {
    gap: Spacing.sm,
  },
  label: {
    fontSize: Font.size.sm,
    fontWeight: Font.weight.bold,
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    fontSize: Font.size.md,
    color: Colors.textPrimary,
    backgroundColor: Colors.white,
    fontFamily: Font.family,
  },
  passwordRow: {
    position: 'relative',
  },
  passwordInput: {
    paddingRight: 72,
  },
  showPasswordBtn: {
    position: 'absolute',
    right: Spacing.md,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  showPasswordText: {
    color: Colors.primary,
    fontWeight: Font.weight.bold,
    fontSize: Font.size.sm,
    fontFamily: Font.family,
  },
  loginButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
    ...Shadow.strong,
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginButtonText: {
    color: Colors.white,
    fontSize: Font.size.md,
    fontWeight: Font.weight.bold,
    fontFamily: Font.family,
  },
  helperText: {
    textAlign: 'center',
    fontSize: Font.size.xs,
    color: Colors.textTertiary,
    lineHeight: 18,
    fontFamily: Font.family,
  },
});
