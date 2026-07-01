import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Image,
  Dimensions,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { apiClient } from '../../../core/network/apiClient';
import { API_BASE_URL } from '../../../config/api';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Font, Radius, Spacing, Shadow } from '../../../theme';
import { formatAttendanceTime } from '../../../core/utils/formatDateTime';

const { width } = Dimensions.get('window');
const CELL_SIZE = (width - 80) / 7;

const COLOR_MAP: Record<string, { bg: string; text: string; border: string }> = {
  'Present': { bg: Colors.presentBg, text: Colors.presentText, border: '#A7F3D0' },
  'Absent': { bg: Colors.absentBg, text: Colors.absentText, border: Colors.primaryMid },
  'Pending Attendance': { bg: Colors.pendingBg, text: Colors.pendingText, border: Colors.infoMid },
  'Rejected': { bg: Colors.absentBg, text: Colors.absentText, border: Colors.primaryMid },
  'Pending Re-Attendance': { bg: Colors.accentLight, text: Colors.accent, border: Colors.accentMid },
  'Correction Pending': { bg: Colors.warningLight, text: Colors.warning, border: Colors.warningMid },
  'Correction Approved': { bg: Colors.presentBg, text: Colors.presentText, border: '#A7F3D0' },
  'Holiday': { bg: '#F1F5F9', text: '#475569', border: '#E2E8F0' },
  'Week Off': { bg: '#F1F5F9', text: '#475569', border: '#E2E8F0' },
  'Leave': { bg: Colors.accentLight, text: Colors.accent, border: Colors.accentMid },
  'Future': { bg: '#FFFFFF', text: '#94A3B8', border: '#F1F5F9' },
};

export const MyAttendanceScreen = ({ navigation }: { navigation: any }) => {
  const isFocused = useIsFocused();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [calendarData, setCalendarData] = useState<any>({});
  const [summary, setSummary] = useState({
    present: 0,
    absent: 0,
    week_off: 0,
    holiday: 0,
    correction_pending: 0,
    correction_approved: 0,
    pending_attendance: 0,
    rejected_attendance: 0,
    pending_reattendance: 0,
  });
  const [selectedDayDetails, setSelectedDayDetails] = useState<any>(null);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const fetchCalendarData = async (dateObj: Date) => {
    setLoading(true);
    fadeAnim.setValue(0);
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const monthStr = `${year}-${month}`;

    try {
      const res = await apiClient.get(`/attendance/calendar?month=${monthStr}`);
      if (res.data.success) {
        setCalendarData(res.data.days);
        setSummary(res.data.summary);
        
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }).start();
      }
    } catch (err) {
      console.error('Failed to fetch calendar data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isFocused) {
      fetchCalendarData(currentDate);
    }
  }, [currentDate, isFocused]);

  const changeMonth = (direction: number) => {
    const newDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + direction, 1);
    setCurrentDate(newDate);
    setSelectedDayDetails(null);
  };

  const getImageUrl = (path: string) => {
    if (!path) return null;
    const domain = API_BASE_URL.split('/api/staff')[0];
    return `${domain}/static/${path}`;
  };

  // Generate calendar grid dates
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay(); // Day of week (0-6)
  const totalDays = new Date(year, month + 1, 0).getDate();

  const daysGrid: (string | null)[] = [];
  for (let i = 0; i < firstDayIndex; i++) {
    daysGrid.push(null);
  }
  for (let d = 1; d <= totalDays; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    daysGrid.push(dateStr);
  }

  const handleDatePress = (dateStr: string | null) => {
    if (!dateStr) return;
    const dayData = calendarData[dateStr];
    if (dayData) {
      setSelectedDayDetails(dayData);
    } else {
      setSelectedDayDetails({
        date: dateStr,
        status: 'Absent',
        check_in: null,
        check_out: null,
        gps_status: 'Not Available',
        selfie_proof: null,
        correction_status: null,
      });
    }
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
        <Text style={styles.headerTitle}>My Attendance</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Month Selector */}
        <View style={styles.monthSelector}>
          <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.arrowBtn}>
            <Ionicons name="chevron-back" size={20} color={Colors.primary} />
          </TouchableOpacity>
          <Text style={styles.monthLabel}>
            {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
          </Text>
          <TouchableOpacity onPress={() => changeMonth(1)} style={styles.arrowBtn}>
            <Ionicons name="chevron-forward" size={20} color={Colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Calendar Grid */}
        {loading ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <Animated.View style={[styles.calendarCard, { opacity: fadeAnim }]}>
            {/* Week Headers */}
            <View style={styles.weekHeaders}>
              {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((w, idx) => (
                <Text key={idx} style={[styles.weekText, { width: CELL_SIZE }]}>{w}</Text>
              ))}
            </View>

            {/* Days Grid */}
            <View style={styles.daysGrid}>
              {daysGrid.map((dateStr, idx) => {
                if (!dateStr) {
                  return <View key={`empty-${idx}`} style={[styles.dayCellEmpty, { width: CELL_SIZE, height: CELL_SIZE }]} />;
                }
                const dayNum = parseInt(dateStr.split('-')[2]);
                const dayData = calendarData[dateStr] || { status: 'Absent' };
                const colors = COLOR_MAP[dayData.status] || COLOR_MAP.Absent;

                return (
                  <TouchableOpacity
                    key={dateStr}
                    style={[styles.dayCell, { width: CELL_SIZE, height: CELL_SIZE, backgroundColor: colors.bg, borderColor: colors.border }]}
                    onPress={() => handleDatePress(dateStr)}
                  >
                    <Text style={[styles.dayNumText, { color: colors.text }]}>{dayNum}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Animated.View>
        )}

        {/* Attendance Summary */}
        <View style={styles.summaryGrid}>
          <View style={styles.summaryRow}>
            <View style={[styles.summaryCard, { borderLeftColor: Colors.presentText }]}>
              <Text style={styles.summaryVal}>{summary.present}</Text>
              <Text style={styles.summaryLbl}>Present</Text>
            </View>
            <View style={[styles.summaryCard, { borderLeftColor: Colors.absentText }]}>
              <Text style={styles.summaryVal}>{summary.absent}</Text>
              <Text style={styles.summaryLbl}>Absent</Text>
            </View>
          </View>
          <View style={styles.summaryRow}>
            <View style={[styles.summaryCard, { borderLeftColor: '#475569' }]}>
              <Text style={styles.summaryVal}>{summary.week_off}</Text>
              <Text style={styles.summaryLbl}>Week Off</Text>
            </View>
            <View style={[styles.summaryCard, { borderLeftColor: Colors.info }]}>
              <Text style={styles.summaryVal}>{summary.holiday}</Text>
              <Text style={styles.summaryLbl}>Holidays</Text>
            </View>
          </View>
          <View style={styles.summaryRow}>
            <View style={[styles.summaryCard, { borderLeftColor: Colors.warning }]}>
              <Text style={styles.summaryVal}>{summary.pending_attendance}</Text>
              <Text style={styles.summaryLbl}>Pending Att.</Text>
            </View>
            <View style={[styles.summaryCard, { borderLeftColor: Colors.absentText }]}>
              <Text style={styles.summaryVal}>{summary.rejected_attendance}</Text>
              <Text style={styles.summaryLbl}>Rejected</Text>
            </View>
          </View>
        </View>

        {/* Day Details View */}
        {selectedDayDetails && (
          <View style={styles.detailsCard}>
            <Text style={styles.detailsTitle}>
              Details for {new Date(selectedDayDetails.date).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}
            </Text>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Status:</Text>
              <Text style={[styles.detailValue, { fontWeight: '700', color: (COLOR_MAP[selectedDayDetails.status] || COLOR_MAP.Absent).text }]}>
                {selectedDayDetails.status}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Check-In:</Text>
              <Text style={styles.detailValue}>{formatAttendanceTime(selectedDayDetails.check_in, { date: selectedDayDetails.date })}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Check-Out:</Text>
              <Text style={styles.detailValue}>{formatAttendanceTime(selectedDayDetails.check_out, { date: selectedDayDetails.date })}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>GPS Status:</Text>
              <Text style={styles.detailValue}>{selectedDayDetails.gps_status}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Remarks:</Text>
              <Text style={styles.detailValue}>{selectedDayDetails.remarks || '—'}</Text>
            </View>

            {selectedDayDetails.selfie_proof && (
              <View style={styles.selfieContainer}>
                <Text style={styles.detailLabel}>Selfie Proof:</Text>
                <Image
                  source={{ uri: getImageUrl(selectedDayDetails.selfie_proof) || '' }}
                  style={styles.selfieImage}
                  resizeMode="cover"
                />
              </View>
            )}

            {/* Attendance Correction Workflow for Absent Days */}
            {selectedDayDetails.status === 'Absent' && (
              <View style={styles.missingContainer}>
                <View style={styles.missingBanner}>
                  <Ionicons name="alert-circle" size={20} color={Colors.absentText} />
                  <Text style={styles.missingText}>Attendance Missing</Text>
                </View>
                <TouchableOpacity
                  style={styles.correctionBtn}
                  onPress={() => navigation.navigate('CorrectionRequest', { date: selectedDayDetails.date })}
                >
                  <Text style={styles.correctionBtnText}>✍️ Request Correction</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Re-Attendance Request Workflow for Rejected Attendance */}
            {selectedDayDetails.status === 'Rejected' && (
              <View style={styles.missingContainer}>
                <View style={[styles.missingBanner, { backgroundColor: Colors.absentBg, borderLeftColor: Colors.absentText }]}>
                  <Ionicons name="close-circle" size={20} color={Colors.absentText} />
                  <Text style={styles.missingText}>Attendance Rejected</Text>
                </View>
                <TouchableOpacity
                  style={[styles.correctionBtn, { backgroundColor: Colors.absentBg, borderColor: Colors.absentText, borderWidth: 1 }]}
                  onPress={() => navigation.navigate('ReattendanceRequest', { attendanceId: selectedDayDetails.attendance_id, date: selectedDayDetails.date })}
                >
                  <Text style={[styles.correctionBtnText, { color: Colors.absentText }]}>🔄 Request Re-Attendance</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </ScrollView>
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
  container: { padding: 20, gap: 20 },
  monthSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    padding: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  arrowBtn: { padding: 8 },
  monthLabel: { fontSize: Font.size.base, fontWeight: '800', color: Colors.textPrimary, fontFamily: Font.family },
  loaderBox: { height: 280, justifyContent: 'center', alignItems: 'center' },
  calendarCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: 16,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadow.card,
  },
  weekHeaders: { flexDirection: 'row', marginBottom: 12 },
  weekText: { textAlign: 'center', fontWeight: '800', color: Colors.textTertiary, fontSize: 12, fontFamily: Font.family },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, width: CELL_SIZE * 7 },
  dayCell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radius.sm,
    borderWidth: 1.5,
  },
  dayCellEmpty: {
    width: CELL_SIZE,
    height: CELL_SIZE,
  },
  dayNumText: { fontSize: 13, fontWeight: '700', fontFamily: Font.family },
  summaryGrid: { gap: 10 },
  summaryRow: { flexDirection: 'row', gap: 10 },
  summaryCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    padding: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderLeftWidth: 4,
    alignItems: 'center',
    ...Shadow.card,
  },
  summaryVal: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary, fontFamily: Font.family },
  summaryLbl: { fontSize: 10, color: Colors.textSecondary, marginTop: 2, fontWeight: '600', fontFamily: Font.family },
  detailsCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: 20,
    borderWidth: 1.5,
    borderColor: Colors.border,
    gap: 12,
    ...Shadow.card,
  },
  detailsTitle: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary, marginBottom: 6, fontFamily: Font.family },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailLabel: { fontSize: 14, color: Colors.textSecondary, fontWeight: '600', fontFamily: Font.family },
  detailValue: { fontSize: 14, color: Colors.textPrimary, fontWeight: '600', fontFamily: Font.family },
  selfieContainer: { gap: 8, marginTop: 8 },
  selfieImage: { width: '100%', height: 200, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border },
  missingContainer: {
    marginTop: 12,
    gap: 12,
  },
  missingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.absentBg,
    padding: 12,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
    gap: 8,
  },
  missingText: {
    color: Colors.absentText,
    fontWeight: '700',
    fontSize: 13,
    fontFamily: Font.family,
  },
  correctionBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    padding: 16,
    alignItems: 'center',
    ...Shadow.strong,
  },
  correctionBtnText: { color: Colors.textOnColor, fontWeight: '700', fontSize: 14, fontFamily: Font.family },
});
