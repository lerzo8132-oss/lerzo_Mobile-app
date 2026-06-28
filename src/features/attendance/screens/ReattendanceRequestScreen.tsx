import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiClient } from '../../../core/network/apiClient';
import { ENDPOINTS } from '../../../config/api';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Font, Radius, Shadow, Spacing } from '../../../theme';

export const ReattendanceRequestScreen = ({
  route,
  navigation,
}: {
  route: any;
  navigation: any;
}) => {
  const { attendanceId, date } = route.params || {};
  const [explanation, setExplanation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!explanation.trim()) {
      setError('Please provide an explanation for the re-attendance request.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const response = await apiClient.post(
        ENDPOINTS.REQUEST_REATTENDANCE(attendanceId),
        { explanation: explanation.trim() },
      );
      if (response.data.success) {
        Alert.alert(
          'Request Submitted',
          'Your re-attendance request has been submitted for admin review.',
        );
        navigation.goBack();
      } else {
        setError(response.data.error || 'Failed to submit request.');
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Network error occurred. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Custom minimal header */}
      <View style={styles.customHeader}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Re-Attendance Request</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Info card */}
          <View style={styles.infoCard}>
            <View style={styles.infoIconWrap}>
              <Ionicons name="refresh-circle-outline" size={28} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoTitle}>What is this?</Text>
              <Text style={styles.infoDesc}>
                Submit a short explanation so the admin can review your rejected attendance
                record and approve re-entry.
              </Text>
            </View>
          </View>

          {/* Date context pill */}
          {date && (
            <View style={styles.datePill}>
              <Ionicons name="calendar-outline" size={14} color={Colors.primary} />
              <Text style={styles.datePillText}>Attendance Date: {date}</Text>
            </View>
          )}

          {/* Error banner */}
          {error && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle-outline" size={16} color={Colors.absentText} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Form card */}
          <View style={styles.formCard}>
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Explanation *</Text>
              <Text style={styles.fieldHint}>
                Be clear and concise. Mention the exact reason your attendance was rejected.
              </Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Describe why this attendance should be re-reviewed…"
                placeholderTextColor={Colors.textTertiary}
                value={explanation}
                onChangeText={setExplanation}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />
              <Text style={styles.charCount}>{explanation.trim().length} characters</Text>
            </View>

            {/* Submit button */}
            <TouchableOpacity
              style={[styles.submitBtn, submitting && styles.submitDisabled]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator color={Colors.white} size="small" />
              ) : (
                <>
                  <Ionicons name="send-outline" size={18} color={Colors.white} />
                  <Text style={styles.submitBtnText}>Submit Request</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Disclaimer */}
          <View style={styles.disclaimer}>
            <Ionicons name="information-circle-outline" size={14} color={Colors.textTertiary} />
            <Text style={styles.disclaimerText}>
              Requests are reviewed by admin. You will be notified once a decision is made.
            </Text>
          </View>

          <View style={{ height: 32 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.bg },

  customHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.base,
    height: 56,
    borderBottomWidth: 1.5,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    padding: Spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: Font.size.lg,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
    textAlign: 'center',
  },

  container: { padding: Spacing.base, gap: Spacing.base },

  // Info card
  infoCard: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.lg,
    padding: Spacing.base,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
  },
  infoIconWrap: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadow.card,
    flexShrink: 0,
  },
  infoTitle: {
    fontSize: Font.size.md,
    fontWeight: Font.weight.black,
    color: Colors.primary,
    fontFamily: Font.family,
    marginBottom: 3,
  },
  infoDesc: {
    fontSize: Font.size.sm,
    color: Colors.primary,
    fontFamily: Font.family,
    fontWeight: Font.weight.medium,
    lineHeight: 18,
    opacity: 0.85,
  },

  // Date pill
  datePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.white,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.primaryMid,
    ...Shadow.card,
  },
  datePillText: {
    fontSize: Font.size.sm,
    fontWeight: Font.weight.bold,
    color: Colors.primary,
    fontFamily: Font.family,
  },

  // Error banner
  errorBanner: {
    backgroundColor: Colors.absentBg,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.absentText,
  },
  errorText: {
    flex: 1,
    color: Colors.absentText,
    fontSize: Font.size.sm,
    fontFamily: Font.family,
    fontWeight: Font.weight.bold,
  },

  // Form card
  formCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.base,
    borderWidth: 1.5,
    borderColor: Colors.border,
    gap: Spacing.base,
    ...Shadow.card,
  },
  fieldBlock: { gap: 6 },
  fieldLabel: {
    fontSize: Font.size.xs,
    fontWeight: Font.weight.black,
    color: Colors.textSecondary,
    fontFamily: Font.family,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  fieldHint: {
    fontSize: Font.size.sm,
    color: Colors.textTertiary,
    fontFamily: Font.family,
    fontWeight: Font.weight.medium,
    lineHeight: 17,
  },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: Font.size.base,
    color: Colors.textPrimary,
    backgroundColor: Colors.bg,
    fontFamily: Font.family,
    fontWeight: Font.weight.medium,
  },
  textArea: { height: 160, textAlignVertical: 'top' },
  charCount: {
    alignSelf: 'flex-end',
    fontSize: Font.size.xs,
    color: Colors.textTertiary,
    fontFamily: Font.family,
    fontWeight: Font.weight.medium,
  },

  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    ...Shadow.strong,
  },
  submitDisabled: { backgroundColor: Colors.primaryMid },
  submitBtnText: {
    color: Colors.white,
    fontWeight: Font.weight.black,
    fontSize: Font.size.base,
    fontFamily: Font.family,
  },

  // Disclaimer
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingHorizontal: 4,
  },
  disclaimerText: {
    flex: 1,
    fontSize: Font.size.xs,
    color: Colors.textTertiary,
    fontFamily: Font.family,
    fontWeight: Font.weight.medium,
    lineHeight: 16,
  },
});
