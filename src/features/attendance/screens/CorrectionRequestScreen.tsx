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
import DateTimePicker from '@react-native-community/datetimepicker';
import { apiClient } from '../../../core/network/apiClient';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Font, Radius, Shadow, Spacing } from '../../../theme';

const CORRECTION_TYPES = [
  'Missed Check-In',
  'Missed Check-Out',
  'Attendance Not Recorded',
  'GPS Failure',
  'Other',
];

export const CorrectionRequestScreen = ({
  route,
  navigation,
}: {
  route: any;
  navigation: any;
}) => {
  const { date } = route.params || {};
  const [correctionType, setCorrectionType] = useState(CORRECTION_TYPES[0]);
  const [reason, setReason] = useState('');
  const [requestDate, setRequestDate] = useState<Date>(
    date ? new Date(date) : new Date(),
  );
  const [checkInTime, setCheckInTime] = useState<Date | null>(null);
  const [checkOutTime, setCheckOutTime] = useState<Date | null>(null);
  const [showCheckInPicker, setShowCheckInPicker] = useState(false);
  const [showCheckOutPicker, setShowCheckOutPicker] = useState(false);
  const [showRequestDatePicker, setShowRequestDatePicker] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formatTimeDisplay = (dateObj: Date | null) => {
    if (!dateObj) return 'Select Time';
    let hours = dateObj.getHours();
    const minutes = String(dateObj.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
  };

  const formatDateDisplay = (dateObj: Date) =>
    dateObj.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

  const formatApiTime = (dateObj: Date | null) => {
    if (!dateObj) return null;
    return `${String(dateObj.getHours()).padStart(2, '0')}:${String(dateObj.getMinutes()).padStart(2, '0')}`;
  };

  const onCheckInChange = (_: any, d?: Date) => {
    setShowCheckInPicker(Platform.OS === 'ios');
    if (d) setCheckInTime(d);
  };

  const onCheckOutChange = (_: any, d?: Date) => {
    setShowCheckOutPicker(Platform.OS === 'ios');
    if (d) setCheckOutTime(d);
  };

  const onRequestDateChange = (_: any, d?: Date) => {
    setShowRequestDatePicker(Platform.OS === 'ios');
    if (d) setRequestDate(d);
  };

  const handleSubmit = async () => {
    if (!reason.trim()) {
      setError('Please provide a reason for the correction.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const response = await apiClient.post('/attendance/correction', {
        date: requestDate.toISOString().slice(0, 10),
        correction_type: correctionType,
        reason: reason.trim(),
        expected_check_in: formatApiTime(checkInTime),
        expected_check_out: formatApiTime(checkOutTime),
        remarks: remarks.trim(),
      });
      if (response.data.success) {
        Alert.alert(
          'Request Submitted',
          'Your regularization request has been sent for admin approval.',
        );
        navigation.goBack();
      } else {
        setError(response.data.error || 'Submission failed.');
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
        <Text style={styles.headerTitle}>Regularization Request</Text>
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
          {/* Page description */}
          <View style={styles.descCard}>
            <Ionicons name="document-text-outline" size={22} color={Colors.primary} />
            <Text style={styles.descText}>
              Request attendance corrections for absent or incorrect logs. Fill in the details
              below accurately.
            </Text>
          </View>

          {/* Error banner */}
          {error && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle-outline" size={16} color={Colors.absentText} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Form Card */}
          <View style={styles.formCard}>
            {/* Target Date */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Target Date</Text>
              <TouchableOpacity
                style={styles.pickerRow}
                onPress={() => setShowRequestDatePicker(true)}
                activeOpacity={0.75}
              >
                <View style={styles.pickerIconBox}>
                  <Ionicons name="calendar-outline" size={18} color={Colors.primary} />
                </View>
                <Text style={styles.pickerText}>{formatDateDisplay(requestDate)}</Text>
                <Ionicons name="chevron-forward" size={16} color={Colors.textTertiary} />
              </TouchableOpacity>
              {showRequestDatePicker && (
                <DateTimePicker
                  value={requestDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={onRequestDateChange}
                />
              )}
            </View>

            {/* Correction Type chips */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Correction Type</Text>
              <View style={styles.chipsWrap}>
                {CORRECTION_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.chip,
                      correctionType === type && styles.chipActive,
                    ]}
                    onPress={() => setCorrectionType(type)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        correctionType === type && styles.chipTextActive,
                      ]}
                    >
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Expected Check-In */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Expected Check-In Time</Text>
              <TouchableOpacity
                style={styles.pickerRow}
                onPress={() => setShowCheckInPicker(true)}
                activeOpacity={0.7}
              >
                <View style={styles.pickerIconBox}>
                  <Ionicons name="time-outline" size={18} color={Colors.primary} />
                </View>
                <Text
                  style={[
                    styles.pickerText,
                    !checkInTime && styles.pickerPlaceholder,
                  ]}
                >
                  {formatTimeDisplay(checkInTime)}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={Colors.textTertiary} />
              </TouchableOpacity>
              {showCheckInPicker && (
                <DateTimePicker
                  value={checkInTime || new Date()}
                  mode="time"
                  is24Hour={false}
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={onCheckInChange}
                />
              )}
            </View>

            {/* Expected Check-Out */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Expected Check-Out Time</Text>
              <TouchableOpacity
                style={styles.pickerRow}
                onPress={() => setShowCheckOutPicker(true)}
                activeOpacity={0.7}
              >
                <View style={styles.pickerIconBox}>
                  <Ionicons name="time-outline" size={18} color={Colors.primary} />
                </View>
                <Text
                  style={[
                    styles.pickerText,
                    !checkOutTime && styles.pickerPlaceholder,
                  ]}
                >
                  {formatTimeDisplay(checkOutTime)}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={Colors.textTertiary} />
              </TouchableOpacity>
              {showCheckOutPicker && (
                <DateTimePicker
                  value={checkOutTime || new Date()}
                  mode="time"
                  is24Hour={false}
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={onCheckOutChange}
                />
              )}
            </View>

            {/* Reason */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Reason for Correction *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Please describe why this correction is needed…"
                placeholderTextColor={Colors.textTertiary}
                value={reason}
                onChangeText={setReason}
                multiline
                numberOfLines={3}
              />
            </View>

            {/* Remarks */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Remarks / Supporting Details</Text>
              <TextInput
                style={styles.input}
                placeholder="Additional notes (optional)"
                placeholderTextColor={Colors.textTertiary}
                value={remarks}
                onChangeText={setRemarks}
              />
            </View>

            {/* Submit */}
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

  descCard: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.lg,
    padding: Spacing.base,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
  },
  descText: {
    flex: 1,
    fontSize: Font.size.sm,
    color: Colors.primary,
    fontFamily: Font.family,
    fontWeight: Font.weight.medium,
    lineHeight: 18,
  },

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

  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: Colors.bg,
    gap: 10,
  },
  pickerIconBox: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerText: {
    flex: 1,
    fontSize: Font.size.base,
    color: Colors.textPrimary,
    fontFamily: Font.family,
    fontWeight: Font.weight.bold,
  },
  pickerPlaceholder: { color: Colors.textTertiary },

  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.bg,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: Font.size.sm,
    fontWeight: Font.weight.bold,
    color: Colors.textSecondary,
    fontFamily: Font.family,
  },
  chipTextActive: { color: Colors.primary },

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
  textArea: { height: 90, textAlignVertical: 'top' },

  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
    ...Shadow.strong,
  },
  submitDisabled: { backgroundColor: Colors.primaryMid },
  submitBtnText: {
    color: Colors.white,
    fontWeight: Font.weight.black,
    fontSize: Font.size.base,
    fontFamily: Font.family,
  },
});
