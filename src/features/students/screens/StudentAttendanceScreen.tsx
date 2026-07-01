import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from '../../../core/network/apiClient';
import { ENDPOINTS } from '../../../config/api';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Font, Radius, Shadow, Spacing } from '../../../theme';
import { formatScheduleTimeRange } from '../../../core/utils/formatDateTime';

type AttendanceStatus = 'Present' | 'Absent' | 'Late';

interface Student {
  id: number;
  name: string;
  enrollment_number: string;
  mobile: string;
  fee_status: string;
  balance_fees: number;
  last_payment_date: string | null;
  attendance_today: AttendanceStatus | null;
}

interface AttendanceMap {
  [studentId: number]: AttendanceStatus;
}

const OFFLINE_QUEUE_KEY = 'lerzo_offline_attendance_queue';

const AVATAR_PALETTES = [
  { bg: Colors.primaryLight, text: Colors.primary },
  { bg: Colors.presentBg, text: Colors.presentText },
  { bg: Colors.infoLight, text: Colors.info },
  { bg: Colors.warningLight, text: Colors.warning },
  { bg: Colors.accentLight, text: Colors.accent },
];

function getAvatarPalette(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

const FeeChip = ({ status, balance }: { status: string; balance: number }) => {
  const isPaid    = status === 'Paid';
  const isPartial = status === 'Partial';
  const cfg = isPaid
    ? { bg: Colors.presentBg, text: Colors.presentText, label: '✓ Paid' }
    : isPartial
    ? { bg: Colors.lateBg,    text: Colors.lateText,    label: `₹${balance.toLocaleString('en-IN')} due` }
    : { bg: Colors.absentBg,  text: Colors.absentText,  label: `₹${balance.toLocaleString('en-IN')} unpaid` };

  return (
    <View style={[styles.feeChip, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.feeChipText, { color: cfg.text }]}>{cfg.label}</Text>
    </View>
  );
};

const STATUS_CONFIG = [
  { key: 'Present' as AttendanceStatus, short: 'P', activeBg: Colors.presentBg, activeBorder: Colors.presentText,    activeText: Colors.presentText },
  { key: 'Absent'  as AttendanceStatus, short: 'A', activeBg: Colors.absentBg,  activeBorder: Colors.absentText,   activeText: Colors.absentText  },
  { key: 'Late'    as AttendanceStatus, short: 'L', activeBg: Colors.lateBg,    activeBorder: Colors.warning,   activeText: Colors.lateText    },
];

type StudentRowProps = {
  item: Student;
  index: number;
  status: AttendanceStatus | undefined;
  listAnim: Animated.Value;
  onMark: (studentId: number, status: AttendanceStatus) => void;
};

const StudentRow = ({ item, index, status, listAnim, onMark }: StudentRowProps) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const initials = item.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const palette = getAvatarPalette(item.name);
  const itemAnim = listAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [30 + index * 6, 0],
  });
  const itemOpacity = listAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  const borderColor = status === 'Present' ? Colors.presentText
    : status === 'Absent' ? Colors.absentText
    : status === 'Late' ? Colors.warning
    : Colors.border;

  return (
    <Animated.View style={{ transform: [{ translateY: itemAnim }, { scale: scaleAnim }], opacity: itemOpacity }}>
      <View style={[styles.studentCard, { borderColor }]}>
        <View style={[styles.avatar, { backgroundColor: palette.bg }]}>
          <Text style={[styles.avatarText, { color: palette.text }]}>{initials}</Text>
        </View>

        <View style={styles.studentInfo}>
          <Text style={styles.studentName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.enrollText}>#{item.enrollment_number}</Text>
          <FeeChip status={item.fee_status} balance={item.balance_fees} />
        </View>

        <View style={styles.statusBtns}>
          {STATUS_CONFIG.map(({ key, short, activeBg, activeBorder, activeText }) => (
            <TouchableOpacity
              key={key}
              style={[
                styles.statusBtn,
                status === key && { backgroundColor: activeBg, borderColor: activeBorder },
              ]}
              onPress={() => {
                Animated.sequence([
                  Animated.spring(scaleAnim, { toValue: 0.93, useNativeDriver: true, tension: 300, friction: 10 }),
                  Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 200, friction: 8 }),
                ]).start();
                onMark(item.id, key);
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.statusBtnText, status === key && { color: activeText }]}>{short}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </Animated.View>
  );
};

export const StudentAttendanceScreen = ({ route, navigation }: { route: any; navigation: any }) => {
  const { batch } = route.params;
  const [students,   setStudents]   = useState<Student[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [attendance, setAttendance] = useState<AttendanceMap>({});
  const [error,      setError]      = useState<string | null>(null);

  const listAnim = useRef(new Animated.Value(0)).current;

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    listAnim.setValue(0);
    try {
      const res = await apiClient.get(ENDPOINTS.STUDENTS(batch.id));
      if (res.data.success) {
        const data: Student[] = res.data.students || [];
        await AsyncStorage.setItem(`students_batch_${batch.id}`, JSON.stringify(data));
        setStudents(data);
        const preFill: AttendanceMap = {};
        data.forEach((s) => { if (s.attendance_today) preFill[s.id] = s.attendance_today; });
        setAttendance(preFill);
        Animated.spring(listAnim, { toValue: 1, tension: 55, friction: 9, useNativeDriver: true }).start();
      } else {
        throw new Error(res.data.error || 'Failed to load students');
      }
    } catch (err: any) {
      const cached = await AsyncStorage.getItem(`students_batch_${batch.id}`);
      if (cached) {
        const parsed: Student[] = JSON.parse(cached);
        setStudents(parsed);
        const preFill: AttendanceMap = {};
        parsed.forEach((s) => { if (s.attendance_today) preFill[s.id] = s.attendance_today; });
        setAttendance(preFill);
        setError(`Showing cached data — live sync failed. Pull to refresh when online.`);
        Animated.spring(listAnim, { toValue: 1, tension: 55, friction: 9, useNativeDriver: true }).start();
      } else {
        setError(err.response?.data?.error || err.message || 'Failed to load students');
      }
    } finally {
      setLoading(false);
    }
  }, [batch.id, listAnim]);

  useFocusEffect(
    useCallback(() => {
      void fetchStudents();
    }, [fetchStudents]),
  );

  const markStudent = (studentId: number, status: AttendanceStatus) => {
    setAttendance((prev) => {
      if (prev[studentId] === status) {
        const next = { ...prev };
        delete next[studentId];
        return next;
      }
      return { ...prev, [studentId]: status };
    });
  };

  const markAll = (status: AttendanceStatus) => {
    const all: AttendanceMap = {};
    students.forEach((s) => { all[s.id] = status; });
    setAttendance(all);
  };

  const submitAttendance = async () => {
    const attendances = Object.entries(attendance).map(([student_id, status]) => ({
      student_id: parseInt(student_id),
      status,
      remarks: '',
    }));
    if (attendances.length === 0) {
      Alert.alert('Nothing marked', 'Please mark at least one student before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.post(ENDPOINTS.SUBMIT_ATTENDANCE(batch.id), { attendances });
      if (res.data.success) {
        Alert.alert('Saved', 'Attendance submitted successfully.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        throw new Error(res.data.error || 'Could not save attendance');
      }
    } catch (err: any) {
      if (err.response?.data?.error) {
        Alert.alert('Save Failed', err.response.data.error);
        return;
      }
      const existing = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
      const queue = existing ? JSON.parse(existing) : [];
      queue.push({ batchId: batch.id, attendances, timestamp: Date.now() });
      await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
      Alert.alert(
        'Queued Offline',
        'No connection found. Attendance saved locally and will sync when you reopen the app online.',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } finally {
      setSubmitting(false);
    }
  };

  const markedCount  = Object.keys(attendance).length;
  const presentCount = Object.values(attendance).filter((s) => s === 'Present').length;
  const absentCount  = Object.values(attendance).filter((s) => s === 'Absent').length;
  const lateCount    = Object.values(attendance).filter((s) => s === 'Late').length;
  const pendingCount = students.length - markedCount;

  const renderStudent = ({ item, index }: { item: Student; index: number }) => (
    <StudentRow
      item={item}
      index={index}
      status={attendance[item.id]}
      listAnim={listAnim}
      onMark={markStudent}
    />
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* 1. Custom Minimal Top App Bar */}
      <View style={styles.customHeader}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.headerBackBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mark Attendance</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.centreBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading students…</Text>
        </View>
      ) : (
        <>
          {/* Batch summary card */}
          <View style={styles.batchCard}>
            <View style={styles.batchCardTop}>
              <View>
                <Text style={styles.batchName}>{batch.name}</Text>
                <View style={styles.timeRow}>
                  <Ionicons name="time-outline" size={13} color={Colors.textSecondary} />
                  <Text style={styles.batchTime}>{formatScheduleTimeRange(batch.start_time, batch.end_time)}</Text>
                </View>
              </View>
              <View style={styles.totalBadge}>
                <Text style={styles.totalNum}>{students.length}</Text>
                <Text style={styles.totalLabel}>total</Text>
              </View>
            </View>

            {/* Status pills row */}
            <View style={styles.statPills}>
              <View style={[styles.statPill, { backgroundColor: Colors.presentBg }]}>
                <Text style={[styles.statPillNum, { color: Colors.presentText }]}>{presentCount}</Text>
                <Text style={[styles.statPillLabel, { color: Colors.presentText }]}>Present</Text>
              </View>
              <View style={[styles.statPill, { backgroundColor: Colors.absentBg }]}>
                <Text style={[styles.statPillNum, { color: Colors.absentText }]}>{absentCount}</Text>
                <Text style={[styles.statPillLabel, { color: Colors.absentText }]}>Absent</Text>
              </View>
              <View style={[styles.statPill, { backgroundColor: Colors.lateBg }]}>
                <Text style={[styles.statPillNum, { color: Colors.lateText }]}>{lateCount}</Text>
                <Text style={[styles.statPillLabel, { color: Colors.lateText }]}>Late</Text>
              </View>
              <View style={[styles.statPill, { backgroundColor: Colors.pendingBg }]}>
                <Text style={[styles.statPillNum, { color: Colors.pendingText }]}>{pendingCount}</Text>
                <Text style={[styles.statPillLabel, { color: Colors.pendingText }]}>Pending</Text>
              </View>
            </View>
          </View>

          {/* Offline warning */}
          {error && (
            <View style={styles.offlineBanner}>
              <Ionicons name="cloud-offline-outline" size={14} color={Colors.warning} />
              <Text style={styles.offlineBannerText}>{error}</Text>
            </View>
          )}

          {/* Mark All bar */}
          <View style={styles.markAllBar}>
            <Text style={styles.markAllLabel}>Mark all as:</Text>
            {(['Present', 'Absent', 'Late'] as AttendanceStatus[]).map((s) => {
              const cfg = STATUS_CONFIG.find((c) => c.key === s)!;
              return (
                <TouchableOpacity
                  key={s}
                  style={[styles.markAllBtn, { backgroundColor: cfg.activeBg, borderColor: cfg.activeBorder }]}
                  onPress={() => markAll(s)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.markAllBtnText, { color: cfg.activeText }]}>{s}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Student list */}
          <Animated.View style={{ flex: 1 }}>
            <FlatList
              data={students}
              keyExtractor={(item) => String(item.id)}
              renderItem={renderStudent}
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View style={styles.emptyBox}>
                  <Ionicons name="people-outline" size={44} color={Colors.textTertiary} />
                  <Text style={styles.emptyText}>No students in this batch.</Text>
                </View>
              }
            />
          </Animated.View>

          {/* Submit footer */}
          <View style={styles.footer}>
            <View style={styles.footerLeft}>
              <Text style={styles.footerNum}>{markedCount}<Text style={styles.footerOf}>/{students.length}</Text></Text>
              <Text style={styles.footerLabel}>marked</Text>
            </View>
            {/* Progress bar */}
            <View style={styles.progressTrack}>
              <Animated.View
                style={[
                  styles.progressFill,
                  { width: students.length > 0 ? `${(markedCount / students.length) * 100}%` : '0%' as any },
                ]}
              />
            </View>
            <TouchableOpacity
              style={[styles.submitBtn, submitting && styles.submitDisabled]}
              onPress={submitAttendance}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator color={Colors.white} size="small" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle-outline" size={18} color={Colors.white} />
                  <Text style={styles.submitText}>Submit</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea:    { flex: 1, backgroundColor: Colors.bg },
  centreBox:   { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: Font.size.md, color: Colors.textSecondary, fontFamily: Font.family },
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
  headerBackBtn: {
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

  // Batch summary card
  batchCard: {
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.base,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1.5,
    borderBottomColor: Colors.border,
    gap: 12,
  },
  batchCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  batchName: {
    fontSize: Font.size.lg,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  batchTime: {
    fontSize: Font.size.sm,
    color: Colors.textSecondary,
    fontFamily: Font.family,
    fontWeight: Font.weight.medium,
  },
  totalBadge: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
  },
  totalNum:   { fontSize: Font.size.xl, fontWeight: Font.weight.black, color: Colors.textPrimary, fontFamily: Font.family },
  totalLabel: { fontSize: Font.size.xs, fontWeight: Font.weight.medium, color: Colors.textTertiary, fontFamily: Font.family, textTransform: 'uppercase' },

  statPills: { flexDirection: 'row', gap: 8 },
  statPill: {
    flex: 1,
    borderRadius: Radius.md,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 2,
  },
  statPillNum:   { fontSize: Font.size.lg, fontWeight: Font.weight.black, fontFamily: Font.family },
  statPillLabel: { fontSize: Font.size.xs, fontWeight: Font.weight.medium, fontFamily: Font.family },

  // Offline
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.warningLight,
    paddingHorizontal: Spacing.base,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.warningMid,
  },
  offlineBannerText: {
    flex: 1,
    fontSize: Font.size.sm,
    color: Colors.warning,
    fontFamily: Font.family,
    fontWeight: Font.weight.medium,
  },

  // Mark All
  markAllBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.base,
    paddingVertical: 10,
    backgroundColor: Colors.white,
    borderBottomWidth: 1.5,
    borderBottomColor: Colors.border,
  },
  markAllLabel: {
    flex: 1,
    fontSize: Font.size.sm,
    fontWeight: Font.weight.bold,
    color: Colors.textSecondary,
    fontFamily: Font.family,
  },
  markAllBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1.5,
  },
  markAllBtnText: {
    fontSize: Font.size.sm,
    fontWeight: Font.weight.bold,
    fontFamily: Font.family,
  },

  // Student list
  list: { padding: Spacing.md, gap: 8, paddingBottom: 120 },

  studentCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...Shadow.card,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  avatarText: { fontSize: 15, fontWeight: Font.weight.black, fontFamily: Font.family },

  studentInfo: { flex: 1, gap: 3 },
  studentName: {
    fontSize: Font.size.md,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },
  enrollText: {
    fontSize: Font.size.xs,
    color: Colors.textTertiary,
    fontFamily: Font.family,
    fontWeight: Font.weight.medium,
  },

  feeChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    marginTop: 2,
  },
  feeChipText: {
    fontSize: Font.size.xs,
    fontWeight: Font.weight.bold,
    fontFamily: Font.family,
  },

  statusBtns: { flexDirection: 'row', gap: 5 },
  statusBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBtnText: {
    fontSize: Font.size.sm,
    fontWeight: Font.weight.black,
    color: Colors.textTertiary,
    fontFamily: Font.family,
  },

  emptyBox: { alignItems: 'center', paddingTop: 60, gap: 10 },
  emptyText: { fontSize: Font.size.base, color: Colors.textTertiary, fontFamily: Font.family },

  // Footer
  footer: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.md,
    paddingBottom: 28,
    borderTopWidth: 1.5,
    borderTopColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...Shadow.strong,
  },
  footerLeft: { alignItems: 'center', minWidth: 48 },
  footerNum: {
    fontSize: Font.size.xl,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
    lineHeight: 24,
  },
  footerOf: {
    fontSize: Font.size.md,
    color: Colors.textTertiary,
    fontWeight: Font.weight.medium,
  },
  footerLabel: {
    fontSize: 10,
    fontWeight: Font.weight.bold,
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontFamily: Font.family,
  },
  progressTrack: {
    flex: 1,
    height: 4,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    ...Shadow.strong,
  },
  submitDisabled: { backgroundColor: Colors.primaryMid },
  submitText: {
    color: Colors.white,
    fontWeight: Font.weight.black,
    fontSize: Font.size.md,
    fontFamily: Font.family,
  },
});
