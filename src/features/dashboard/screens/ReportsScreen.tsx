import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { apiClient } from '../../../core/network/apiClient';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Font, Radius, Shadow, Spacing } from '../../../theme';

export const ReportsScreen = () => {
  const isFocused = useIsFocused();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    present: 0,
    absent: 0,
    leave: 0,
    week_off: 0,
    holiday: 0,
    correction_pending: 0,
    correction_approved: 0,
    correction_rejected: 0,
    week_off_config: '',
  });
  const [holidayList, setHolidayList] = useState<{ date: string; name: string }[]>([]);
  const progressAnim = useRef(new Animated.Value(0)).current;

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const today = new Date();
      const monthStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
      const res = await apiClient.get(`/attendance/calendar?month=${monthStr}`);
      if (res.data.success) {
        setSummary((prev) => ({ ...prev, ...res.data.summary }));
        setHolidayList(res.data.holiday_list || []);
        Animated.timing(progressAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: false,
        }).start();
      }
    } catch (err) {
      // error handled silently
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isFocused) {
      fetchReportData();
    } else {
      progressAnim.setValue(0);
    }
  }, [isFocused]);

  const totalWorkingDays =
    summary.present +
    summary.absent +
    summary.correction_approved +
    summary.correction_pending +
    summary.leave;
  const attendanceRate =
    totalWorkingDays > 0
      ? Math.round(
          ((summary.present + summary.correction_approved) / totalWorkingDays) * 100,
        )
      : 100;

  const getProgressWidth = (val: number, max: number) => {
    if (max <= 0) return '0%';
    return progressAnim.interpolate({
      inputRange: [0, 1],
      outputRange: ['0%', `${Math.min(100, Math.round((val / max) * 100))}%`],
    });
  };

  const STAT_ROWS: {
    label: string;
    value: number;
    iconName: any;
    iconBg: string;
    iconColor: string;
    barColor: string;
  }[] = [
    {
      label: 'Present Days',
      value: summary.present,
      iconName: 'checkmark-circle-outline',
      iconBg: Colors.presentBg,
      iconColor: Colors.presentText,
      barColor: Colors.presentText,
    },
    {
      label: 'Absent Days',
      value: summary.absent,
      iconName: 'close-circle-outline',
      iconBg: Colors.absentBg,
      iconColor: Colors.absentText,
      barColor: Colors.absentText,
    },
    {
      label: 'Leave Days',
      value: summary.leave,
      iconName: 'briefcase-outline',
      iconBg: Colors.warningLight,
      iconColor: Colors.warning,
      barColor: Colors.warning,
    },
    {
      label: 'Week Off Days',
      value: summary.week_off,
      iconName: 'calendar-outline',
      iconBg: Colors.accentLight,
      iconColor: Colors.accent,
      barColor: Colors.accent,
    },
    {
      label: 'Holidays',
      value: summary.holiday,
      iconName: 'ribbon-outline',
      iconBg: Colors.surfaceAlt,
      iconColor: Colors.textSecondary,
      barColor: Colors.textSecondary,
    },
    {
      label: 'Pending Corrections',
      value: summary.correction_pending,
      iconName: 'time-outline',
      iconBg: Colors.warningLight,
      iconColor: Colors.warning,
      barColor: Colors.warning,
    },
    {
      label: 'Approved Corrections',
      value: summary.correction_approved,
      iconName: 'shield-checkmark-outline',
      iconBg: Colors.presentBg,
      iconColor: Colors.presentText,
      barColor: Colors.presentText,
    },
    {
      label: 'Rejected Corrections',
      value: summary.correction_rejected,
      iconName: 'warning-outline',
      iconBg: Colors.absentBg,
      iconColor: Colors.absentText,
      barColor: Colors.absentText,
    },
  ];

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.customHeader}>
          <Text style={styles.headerTitle}>Reports</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Analysing reports…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Custom minimal header */}
      <View style={styles.customHeader}>
        <Text style={styles.headerTitle}>Reports</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Attendance rate hero card */}
        <View style={styles.scoreCard}>
          <View style={styles.scoreTopRow}>
            <View style={styles.scoreLeft}>
              <Text style={styles.scoreTitle}>Attendance Rate</Text>
              <Text style={styles.scoreSubtitle}>
                Based on working days this month
              </Text>
            </View>
            <View style={styles.percentBadge}>
              <Text style={styles.percentNum}>{attendanceRate}</Text>
              <Text style={styles.percentSuffix}>%</Text>
            </View>
          </View>

          {/* Main progress bar */}
          <View style={styles.mainProgressTrack}>
            <Animated.View
              style={[
                styles.mainProgressFill,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', `${attendanceRate}%`],
                  }),
                  backgroundColor:
                    attendanceRate >= 75 ? Colors.presentText : Colors.absentText,
                },
              ]}
            />
          </View>

          <Text style={styles.scoreFooter}>
            Present for{' '}
            <Text style={styles.scoreBold}>
              {summary.present + summary.correction_approved}
            </Text>{' '}
            out of{' '}
            <Text style={styles.scoreBold}>{totalWorkingDays}</Text>{' '}
            working days
          </Text>
        </View>

        {/* Breakdown Stats */}
        <View style={styles.statsCard}>
          <Text style={styles.sectionTitle}>Breakdown Metrics</Text>

          {STAT_ROWS.map((row, idx) => (
            <View key={row.label}>
              {idx > 0 && <View style={styles.divider} />}
              <View style={styles.statRow}>
                <View style={[styles.iconBox, { backgroundColor: row.iconBg }]}>
                  <Ionicons name={row.iconName} size={18} color={row.iconColor} />
                </View>
                <View style={styles.statContent}>
                  <View style={styles.statTopRow}>
                    <Text style={styles.statLabel}>{row.label}</Text>
                    <Text style={styles.statValue}>{row.value}</Text>
                  </View>
                  <View style={styles.miniTrack}>
                    <Animated.View
                      style={[
                        styles.miniFill,
                        {
                          backgroundColor: row.barColor,
                          width: getProgressWidth(row.value, 31),
                        },
                      ]}
                    />
                  </View>
                </View>
              </View>
            </View>
          ))}

          {summary.week_off_config ? (
            <View>
              <View style={styles.divider} />
              <View style={styles.statRow}>
                <View style={[styles.iconBox, { backgroundColor: Colors.infoLight }]}>
                  <Ionicons name="information-circle-outline" size={18} color={Colors.info} />
                </View>
                <View style={styles.statContent}>
                  <View style={styles.statTopRow}>
                    <Text style={styles.statLabel}>Week Off Config</Text>
                    <Text style={[styles.statValue, { fontSize: Font.size.sm }]}>
                      {summary.week_off_config}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          ) : null}
        </View>

        {/* Holiday list */}
        {holidayList.length > 0 && (
          <View style={styles.holidayCard}>
            <Text style={styles.sectionTitle}>Holiday List</Text>
            {holidayList.map((h, idx) => (
              <View key={h.date}>
                {idx > 0 && <View style={styles.divider} />}
                <View style={styles.holidayRow}>
                  <View style={[styles.iconBox, { backgroundColor: Colors.warningLight }]}>
                    <Ionicons name="sunny-outline" size={16} color={Colors.warning} />
                  </View>
                  <View style={styles.statContent}>
                    <Text style={styles.holidayName}>{h.name}</Text>
                    <Text style={styles.holidayDate}>{h.date}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 32 }} />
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
    paddingHorizontal: Spacing.base,
    height: 56,
    borderBottomWidth: 1.5,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    flex: 1,
    fontSize: Font.size.lg,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },

  loaderBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: {
    fontSize: Font.size.base,
    color: Colors.textSecondary,
    fontFamily: Font.family,
  },

  container: { padding: Spacing.base, gap: Spacing.base, paddingBottom: 32 },

  // Score card
  scoreCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    gap: 14,
    ...Shadow.card,
  },
  scoreTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scoreLeft: { flex: 1, gap: 3 },
  scoreTitle: {
    fontSize: Font.size.lg,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },
  scoreSubtitle: {
    fontSize: Font.size.sm,
    color: Colors.textTertiary,
    fontFamily: Font.family,
    fontWeight: Font.weight.medium,
  },
  percentBadge: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 1,
  },
  percentNum: {
    fontSize: Font.size['2xl'],
    fontWeight: Font.weight.black,
    color: Colors.primary,
    fontFamily: Font.family,
    lineHeight: 28,
  },
  percentSuffix: {
    fontSize: Font.size.lg,
    fontWeight: Font.weight.bold,
    color: Colors.primary,
    fontFamily: Font.family,
    lineHeight: 26,
  },
  mainProgressTrack: {
    height: 10,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 5,
    overflow: 'hidden',
  },
  mainProgressFill: {
    height: '100%',
    borderRadius: 5,
  },
  scoreFooter: {
    fontSize: Font.size.sm,
    color: Colors.textSecondary,
    fontFamily: Font.family,
    fontWeight: Font.weight.medium,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
  },
  scoreBold: {
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
  },

  // Stats card
  statsCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    paddingVertical: Spacing.base,
    paddingHorizontal: Spacing.base,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadow.card,
  },

  // Holiday card
  holidayCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    paddingVertical: Spacing.base,
    paddingHorizontal: Spacing.base,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadow.card,
  },

  sectionTitle: {
    fontSize: Font.size.base,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
    marginBottom: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },

  divider: { height: 1, backgroundColor: Colors.border },

  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: 12,
  },
  holidayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  statContent: { flex: 1, gap: 6 },
  statTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statLabel: {
    fontSize: Font.size.md,
    fontWeight: Font.weight.bold,
    color: Colors.textSecondary,
    fontFamily: Font.family,
  },
  statValue: {
    fontSize: Font.size.base,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },
  miniTrack: {
    height: 5,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 3,
    overflow: 'hidden',
  },
  miniFill: {
    height: '100%',
    borderRadius: 3,
  },

  holidayName: {
    fontSize: Font.size.md,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },
  holidayDate: {
    fontSize: Font.size.sm,
    color: Colors.textTertiary,
    fontFamily: Font.family,
    fontWeight: Font.weight.medium,
    marginTop: 2,
  },
});
