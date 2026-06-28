import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiClient } from '../../../core/network/apiClient';
import { ENDPOINTS } from '../../../config/api';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Colors, Font, Radius, Shadow, Spacing } from '../../../theme';

interface LeaveRecord {
  id: number;
  start_date: string;
  end_date: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  created_at: string;
  reviewed_at: string | null;
}

const STATUS_CFG = {
  Pending:  { bg: Colors.warningLight, text: Colors.warning, icon: 'time-outline',           label: 'Pending'  },
  Approved: { bg: Colors.presentBg, text: Colors.presentText, icon: 'checkmark-circle-outline', label: 'Approved' },
  Rejected: { bg: Colors.absentBg,  text: Colors.absentText,  icon: 'close-circle-outline',   label: 'Rejected' },
};

export const LeaveScreen = () => {
  const navigation = useNavigation<any>();
  const [history,    setHistory]    = useState<LeaveRecord[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [showForm,   setShowForm]   = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [startDate,  setStartDate]  = useState('');
  const [endDate,    setEndDate]    = useState('');
  const [reason,     setReason]     = useState('');
  const [error,      setError]      = useState<string | null>(null);

  const formAnim = useState(new Animated.Value(0))[0];

  const toggleForm = (show: boolean) => {
    setShowForm(show);
    Animated.spring(formAnim, {
      toValue: show ? 1 : 0,
      tension: 60,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(ENDPOINTS.LEAVE_HISTORY);
      if (res.data.success) setHistory(res.data.leave_history);
    } catch (err) {
      console.error('Failed to load leave history', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const applyLeave = async () => {
    if (!startDate || !endDate || !reason.trim()) {
      setError('Please fill in all fields.');
      return;
    }
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(startDate) || !dateRegex.test(endDate)) {
      setError('Use YYYY-MM-DD format (e.g. 2026-06-01).');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiClient.post(ENDPOINTS.LEAVE_APPLY, {
        start_date: startDate,
        end_date:   endDate,
        reason:     reason.trim(),
      });
      if (res.data.success) {
        Alert.alert('Leave Applied!', 'Your request has been submitted for review.');
        toggleForm(false);
        setStartDate('');
        setEndDate('');
        setReason('');
        fetchHistory();
      } else {
        setError(res.data.error || 'Submission failed.');
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderRecord = ({ item }: { item: LeaveRecord }) => {
    const cfg = STATUS_CFG[item.status] ?? STATUS_CFG.Pending;
    const sameDay = item.start_date === item.end_date;
    const dateStr = sameDay ? item.start_date : `${item.start_date} → ${item.end_date}`;

    return (
      <View style={styles.leaveCard}>
        <View style={[styles.leaveSideBar, { backgroundColor: cfg.text }]} />
        <View style={styles.leaveCardBody}>
          <View style={styles.leaveCardTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.leaveDates}>{dateStr}</Text>
              <Text style={styles.leaveReason} numberOfLines={2}>{item.reason}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
              <Ionicons name={cfg.icon as any} size={11} color={cfg.text} />
              <Text style={[styles.statusText, { color: cfg.text }]}>{cfg.label}</Text>
            </View>
          </View>
          <Text style={styles.appliedOn}>
            Applied on {item.created_at.split('T')[0]}
            {item.reviewed_at ? `  •  Reviewed ${item.reviewed_at.split('T')[0]}` : ''}
          </Text>
        </View>
      </View>
    );
  };

  const stats = {
    total:    history.length,
    approved: history.filter((h) => h.status === 'Approved').length,
    pending:  history.filter((h) => h.status === 'Pending').length,
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* 1. Custom Minimal Top App Bar */}
      <View style={styles.customHeader}>
        <TouchableOpacity
          onPress={() => navigation.toggleDrawer()}
          style={styles.headerMenuBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="menu-outline" size={26} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Leave Requests</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        {/* Summary stats bar */}
        <View style={styles.statsBar}>
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statNum, { color: Colors.presentText }]}>{stats.approved}</Text>
            <Text style={styles.statLabel}>Approved</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statNum, { color: Colors.warning }]}>{stats.pending}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <TouchableOpacity
            style={styles.applyBtn}
            onPress={() => toggleForm(!showForm)}
            activeOpacity={0.8}
          >
            <Ionicons name={showForm ? 'close' : 'add'} size={18} color={Colors.white} />
            <Text style={styles.applyBtnText}>{showForm ? 'Cancel' : 'Apply'}</Text>
          </TouchableOpacity>
        </View>

        {/* New leave form */}
        {showForm && (
          <Animated.View
            style={[
              styles.formCard,
              {
                opacity:   formAnim,
                transform: [{ translateY: formAnim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }],
              },
            ]}
          >
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Text style={styles.formTitle}>New Leave Request</Text>

              {error && (
                <View style={styles.formError}>
                  <Ionicons name="alert-circle-outline" size={14} color={Colors.absentText} />
                  <Text style={styles.formErrorText}>{error}</Text>
                </View>
              )}

              <View style={styles.dateRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Start Date</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={Colors.textTertiary}
                    value={startDate}
                    onChangeText={setStartDate}
                    keyboardType="numbers-and-punctuation"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>End Date</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={Colors.textTertiary}
                    value={endDate}
                    onChangeText={setEndDate}
                    keyboardType="numbers-and-punctuation"
                  />
                </View>
              </View>

              <Text style={styles.label}>Reason</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Briefly explain the reason for leave…"
                placeholderTextColor={Colors.textTertiary}
                value={reason}
                onChangeText={setReason}
                multiline
                numberOfLines={4}
              />

              <TouchableOpacity
                style={[styles.submitBtn, submitting && styles.submitDisabled]}
                onPress={applyLeave}
                disabled={submitting}
                activeOpacity={0.85}
              >
                {submitting ? (
                  <ActivityIndicator color={Colors.white} size="small" />
                ) : (
                  <>
                    <Ionicons name="paper-plane-outline" size={16} color={Colors.white} />
                    <Text style={styles.submitText}>Submit Request</Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          </Animated.View>
        )}

        {/* History list */}
        {!showForm && (
          <>
            <Text style={styles.sectionHeading}>Leave History</Text>
            {loading ? (
              <View style={styles.centreBox}>
                <ActivityIndicator color={Colors.primary} size="large" />
              </View>
            ) : (
              <FlatList
                data={history}
                keyExtractor={(item) => String(item.id)}
                renderItem={renderRecord}
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                  <View style={styles.emptyBox}>
                    <View style={styles.emptyIllustration}>
                      <Ionicons name="calendar-outline" size={36} color={Colors.textTertiary} />
                    </View>
                    <Text style={styles.emptyTitle}>No requests yet</Text>
                    <Text style={styles.emptyText}>Tap "Apply" above to request a leave.</Text>
                  </View>
                }
              />
            )}
          </>
        )}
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
    paddingHorizontal: 16,
    height: 56,
    borderBottomWidth: 1.5,
    borderBottomColor: Colors.border,
  },
  headerMenuBtn: {
    padding: Spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: Font.size.lg,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1.5,
    borderBottomColor: Colors.border,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statNum: {
    fontSize: Font.size.xl,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
    lineHeight: 26,
  },
  statLabel: {
    fontSize: Font.size.xs,
    fontWeight: Font.weight.medium,
    color: Colors.textTertiary,
    fontFamily: Font.family,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  statDivider: { width: 1, height: 32, backgroundColor: Colors.border },
  applyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginLeft: 12,
    ...Shadow.strong,
  },
  applyBtnText: {
    color: Colors.white,
    fontWeight: Font.weight.bold,
    fontSize: Font.size.sm,
    fontFamily: Font.family,
  },
  formCard: {
    backgroundColor: Colors.white,
    margin: Spacing.base,
    borderRadius: Radius.xl,
    padding: Spacing.base,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadow.card,
  },
  formTitle: {
    fontSize: Font.size.lg,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
    marginBottom: Spacing.md,
  },
  formError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.absentBg,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
  },
  formErrorText: {
    flex: 1,
    fontSize: Font.size.sm,
    color: Colors.absentText,
    fontFamily: Font.family,
  },
  dateRow: { flexDirection: 'row', gap: 10 },
  label: {
    fontSize: Font.size.sm,
    fontWeight: Font.weight.bold,
    color: Colors.textSecondary,
    fontFamily: Font.family,
    marginBottom: 5,
    marginTop: Spacing.md,
  },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 12,
    fontSize: Font.size.md,
    color: Colors.textPrimary,
    backgroundColor: '#F9FAFB',
    fontFamily: Font.family,
  },
  textArea: { height: 90, textAlignVertical: 'top' },
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: Spacing.base,
    ...Shadow.strong,
  },
  submitDisabled: { backgroundColor: Colors.primaryMid },
  submitText: {
    color: Colors.white,
    fontWeight: Font.weight.black,
    fontSize: Font.size.md,
    fontFamily: Font.family,
  },
  sectionHeading: {
    fontSize: Font.size.sm,
    fontWeight: Font.weight.bold,
    color: Colors.textSecondary,
    fontFamily: Font.family,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.base,
    paddingBottom: Spacing.sm,
  },
  list: { padding: Spacing.md, gap: 10, paddingBottom: 32 },
  leaveCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    flexDirection: 'row',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadow.card,
  },
  leaveSideBar: { width: 4 },
  leaveCardBody: { flex: 1, padding: Spacing.md, gap: 8 },
  leaveCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  leaveDates: {
    fontSize: Font.size.md,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
    marginBottom: 3,
  },
  leaveReason: {
    fontSize: Font.size.sm,
    color: Colors.textSecondary,
    fontFamily: Font.family,
    lineHeight: 18,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radius.full,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: Font.size.xs,
    fontWeight: Font.weight.black,
    fontFamily: Font.family,
  },
  appliedOn: {
    fontSize: Font.size.xs,
    color: Colors.textTertiary,
    fontFamily: Font.family,
    fontWeight: Font.weight.medium,
  },
  centreBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyBox: { alignItems: 'center', paddingTop: 60, gap: 10 },
  emptyIllustration: {
    width: 72,
    height: 72,
    borderRadius: Radius.xl,
    backgroundColor: Colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: Font.size.lg,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },
  emptyText: {
    fontSize: Font.size.md,
    color: Colors.textTertiary,
    fontFamily: Font.family,
    textAlign: 'center',
  },
});
