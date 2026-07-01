import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Platform,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { useAuthStore } from '../../auth/useAuthStore';
import { apiClient } from '../../../core/network/apiClient';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Font, Radius, Spacing, Shadow } from '../../../theme';
import { formatAttendanceTime } from '../../../core/utils/formatDateTime';

const { width } = Dimensions.get('window');

const CATEGORIES = [
  { id: 'all', label: 'All', icon: 'home' },
  { id: 'attendance', label: 'Attendance', icon: 'calendar-outline', screen: 'My Attendance' },
  { id: 'students', label: 'Students', icon: 'people-outline', screen: 'My Students' },
  { id: 'leaves', label: 'Leaves', icon: 'document-text-outline', screen: 'Leave Requests' },
  { id: 'reports', label: 'Reports', icon: 'bar-chart-outline', screen: 'Reports' },
  { id: 'profile', label: 'Profile', icon: 'person-circle-outline', screen: 'Profile' },
];

type TodayAttendanceState = 'none' | 'marked' | 'pending' | 'rejected';

function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const DashboardScreen = ({ navigation }: { navigation: any }) => {
  const { staff } = useAuthStore();
  const isFocused = useIsFocused();
  const [todayState, setTodayState] = useState<TodayAttendanceState>('none');
  const [todayCheckInTime, setTodayCheckInTime] = useState<string | null>(null);
  const [todayRejectionReason, setTodayRejectionReason] = useState<string | null>(null);
  const [showPromoCard, setShowPromoCard] = useState(true);
  const isNavigating = useRef(false);

  // Safe navigation debouncing to protect against multiple taps
  const handleSafeNavigate = (screenName: string) => {
    if (isNavigating.current) return;
    isNavigating.current = true;
    navigation.navigate(screenName);
    setTimeout(() => {
      isNavigating.current = false;
    }, 800);
  };

  useEffect(() => {
    if (!isFocused) return;
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const monthStr = `${today.getFullYear()}-${month}`;

    const fetchTodayAttendance = async () => {
      try {
        const res = await apiClient.get(`/attendance/calendar?month=${monthStr}`);
        if (res.data.success) {
          const key = getLocalDateKey(today);
          const todayData = res.data.days?.[key];
          const status = String(todayData?.status || '');
          const checkInTime = todayData?.check_in || null;
          const rejectionReason = todayData?.rejection_reason || todayData?.remarks || null;

          if (status === 'Rejected') {
            setTodayState('rejected');
            setTodayCheckInTime(checkInTime);
            setTodayRejectionReason(rejectionReason);
            return;
          }
          if (status === 'Pending Attendance' || status === 'Pending Re-Attendance') {
            setTodayState('pending');
            setTodayCheckInTime(checkInTime);
            setTodayRejectionReason(null);
            return;
          }
          if (status === 'Present' && checkInTime) {
            setTodayState('marked');
            setTodayCheckInTime(checkInTime);
            setTodayRejectionReason(null);
            return;
          }
        }
      } catch (err) {
        // Silently catch errors in background fetching to protect UI performance
      }
      setTodayState('none');
      setTodayCheckInTime(null);
      setTodayRejectionReason(null);
    };

    fetchTodayAttendance();
  }, [isFocused]);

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
        <Text style={styles.headerTitle}>Dashboard</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* 2. Welcome Card Header */}
        <View style={styles.header}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {(staff?.name || 'S').split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <View style={styles.headerText}>
            <Text style={styles.welcomeText}>Welcome back,</Text>
            <Text style={styles.nameText}>{staff?.name || 'Staff Member'}</Text>
          </View>
          <View style={styles.roleBadgeWrap}>
            <Text style={styles.roleBadge}>{staff?.role || 'Staff'}</Text>
          </View>
        </View>

        {/* 3. Categories Carousel */}
        <View style={styles.categoriesContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesScroll}>
            {CATEGORIES.map((cat) => {
              const isAll = cat.id === 'all';
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={styles.categoryTab}
                  activeOpacity={0.7}
                  onPress={() => {
                    if (cat.screen) {
                      handleSafeNavigate(cat.screen);
                    }
                  }}
                >
                  <View style={[styles.categoryIconCircle, isAll && styles.categoryIconCircleActive]}>
                    <Ionicons
                      name={cat.icon as any}
                      size={22}
                      color={isAll ? Colors.white : Colors.textSecondary}
                    />
                  </View>
                  <Text style={[styles.categoryLabel, isAll && styles.categoryLabelActive]}>
                    {cat.label}
                  </Text>
                  {isAll && <View style={styles.activeIndicatorLine} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* 4. Featured Banner Card (Slate theme with mock check-in graphic) */}
        <View style={styles.bannerContainer}>
          <View style={styles.bannerTextSection}>
            <Text style={styles.bannerTag}>SECURITY VERIFICATION</Text>
            <Text style={styles.bannerTitle}>GPS-Fenced Check-In</Text>
            <Text style={styles.bannerSubtitle}>Verify center GPS & take a selfie to mark attendance</Text>
            {todayState === 'marked' ? (
              <View style={styles.markedBadge}>
                <Ionicons name="checkmark-circle" size={18} color={Colors.presentText} />
                <Text style={styles.markedText}>Marked at {formatAttendanceTime(todayCheckInTime, { date: getLocalDateKey() })}</Text>
              </View>
            ) : todayState === 'pending' ? (
              <View style={styles.pendingBadge}>
                <Ionicons name="time-outline" size={18} color={Colors.pendingText} />
                <Text style={styles.pendingText}>
                  Submitted at {formatAttendanceTime(todayCheckInTime, { date: getLocalDateKey() }) || '—'} · Awaiting approval
                </Text>
              </View>
            ) : todayState === 'rejected' ? (
              <View style={styles.rejectedBlock}>
                <View style={styles.rejectedBadge}>
                  <Ionicons name="close-circle" size={18} color={Colors.absentText} />
                  <Text style={styles.rejectedText}>
                    Rejected{todayCheckInTime ? ` at ${formatAttendanceTime(todayCheckInTime, { date: getLocalDateKey() })}` : ''}
                  </Text>
                </View>
                {todayRejectionReason ? (
                  <Text style={styles.rejectedReason} numberOfLines={2}>
                    Reason: {todayRejectionReason}
                  </Text>
                ) : null}
                <TouchableOpacity
                  style={styles.bannerPillButton}
                  activeOpacity={0.8}
                  onPress={() => handleSafeNavigate('CheckIn')}
                >
                  <Text style={styles.bannerPillButtonText}>Check in again</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.bannerPillButton}
                activeOpacity={0.8}
                onPress={() => handleSafeNavigate('CheckIn')}
              >
                <Text style={styles.bannerPillButtonText}>Check in now</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.bannerGraphicSection}>
            {/* Styled mock mobile smartphone checkin UI */}
            <View style={styles.mockPhone}>
              <View style={styles.mockPhoneCamera} />
              <View style={styles.mockPhoneScreen}>
                <View style={styles.mockPhoneHeader}>
                  <Ionicons name="camera-reverse" size={16} color={Colors.primary} />
                </View>
                <View style={styles.mockFaceCircle}>
                  <Ionicons name="person" size={24} color={Colors.primaryMid} />
                </View>
                <View style={styles.mockPillBtn}>
                  <Text style={styles.mockPillText}>Success</Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* 5. My Services Header */}
        <Text style={styles.sectionHeading}>MY SERVICES</Text>

        {/* 6. Services Grid Layout */}
        <View style={styles.servicesGrid}>
          {/* Card 1: Student Attendance */}
          <TouchableOpacity
            style={styles.serviceCard}
            activeOpacity={0.7}
            onPress={() => handleSafeNavigate('My Students')}
          >
            <View style={[styles.serviceIconWrap, { backgroundColor: Colors.primaryLight }]}>
              <Ionicons name="people" size={24} color={Colors.primary} />
            </View>
            <Text style={styles.serviceTitle}>Students</Text>
            <Text style={styles.serviceSubtitle}>Mark batch attendance</Text>
          </TouchableOpacity>

          {/* Card 2: My Attendance */}
          <TouchableOpacity
            style={styles.serviceCard}
            activeOpacity={0.7}
            onPress={() => handleSafeNavigate('My Attendance')}
          >
            <View style={[styles.serviceIconWrap, { backgroundColor: Colors.presentBg }]}>
              <Ionicons name="calendar" size={24} color={Colors.presentText} />
            </View>
            <Text style={styles.serviceTitle}>My Logs</Text>
            <Text style={styles.serviceSubtitle}>View attendance calendar</Text>
          </TouchableOpacity>

          {/* Card 3: Leave Request */}
          <TouchableOpacity
            style={styles.serviceCard}
            activeOpacity={0.7}
            onPress={() => handleSafeNavigate('Leave Requests')}
          >
            <View style={[styles.serviceIconWrap, { backgroundColor: Colors.warningLight }]}>
              <Ionicons name="receipt-outline" size={24} color={Colors.warning} />
            </View>
            <Text style={styles.serviceTitle}>Leaves</Text>
            <Text style={styles.serviceSubtitle}>Apply or request leaves</Text>
          </TouchableOpacity>

          {/* Card 4: Reports */}
          <TouchableOpacity
            style={styles.serviceCard}
            activeOpacity={0.7}
            onPress={() => handleSafeNavigate('Reports')}
          >
            <View style={[styles.serviceIconWrap, { backgroundColor: Colors.infoLight }]}>
              <Ionicons name="bar-chart" size={24} color={Colors.info} />
            </View>
            <Text style={styles.serviceTitle}>Reports</Text>
            <Text style={styles.serviceSubtitle}>Export attendance reports</Text>
          </TouchableOpacity>
        </View>

        {/* 7. Floating Dismissable Promotion/Premium Card */}
        {showPromoCard && (
          <View style={styles.promoCard}>
            <TouchableOpacity
              style={styles.promoCloseBtn}
              onPress={() => setShowPromoCard(false)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={20} color={Colors.white} />
            </TouchableOpacity>
            <View style={styles.promoHeader}>
              <Ionicons name="sparkles-sharp" size={20} color={Colors.white} style={{ marginRight: 6 }} />
              <Text style={styles.promoTitle}>LERZO PREMIUM</Text>
            </View>
            <Text style={styles.promoHeading}>Automated Verification Reports</Text>
            <Text style={styles.promoDesc}>
              Auto-approves GPS logs, correction flows, and keeps your monthly reporting 100% compliant.
            </Text>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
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
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    paddingBottom: 40,
  },

  // 1. Header welcome
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
    backgroundColor: Colors.white,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: Colors.primary,
    fontSize: 15,
    fontWeight: '800',
  },
  headerText: { flex: 1 },
  welcomeText: { fontSize: 11, color: Colors.textSecondary, fontWeight: '500' },
  nameText: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary, marginTop: 2 },
  roleBadgeWrap: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  roleBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.primary,
    textTransform: 'uppercase',
  },

  // 2. Categories Carousel
  categoriesContainer: {
    backgroundColor: Colors.white,
    paddingBottom: 16,
    borderBottomWidth: 1.5,
    borderBottomColor: Colors.border,
  },
  categoriesScroll: {
    paddingHorizontal: 20,
    gap: 16,
  },
  categoryTab: {
    alignItems: 'center',
    width: 76,
    paddingTop: 8,
    position: 'relative',
  },
  categoryIconCircle: {
    width: 52,
    height: 52,
    borderRadius: Radius.lg,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryIconCircleActive: {
    backgroundColor: Colors.textPrimary,
  },
  categoryLabel: {
    fontSize: Font.size.xs,
    color: Colors.textSecondary,
    fontWeight: '700',
    textAlign: 'center',
  },
  categoryLabelActive: {
    color: Colors.textPrimary,
  },
  activeIndicatorLine: {
    position: 'absolute',
    bottom: -16,
    width: 32,
    height: 3,
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },

  // 3. Featured Gradient Banner Card
  bannerContainer: {
    margin: 24,
    borderRadius: Radius.xl,
    backgroundColor: '#EFF6FF', // Soft Premium Blue gradient background
    padding: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: Colors.primaryMid,
    overflow: 'hidden',
  },
  bannerTextSection: {
    flex: 1.2,
    zIndex: 1,
  },
  bannerTag: {
    fontSize: 9,
    fontWeight: '900',
    color: Colors.info,
    letterSpacing: 1,
    marginBottom: 8,
  },
  bannerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
    lineHeight: 22,
    marginBottom: 6,
  },
  bannerSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginBottom: 16,
  },
  bannerPillButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignSelf: 'flex-start',
    ...Shadow.strong,
  },
  bannerPillButtonText: {
    color: Colors.white,
    fontWeight: Font.weight.bold,
    fontSize: 13,
  },
  markedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.full,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignSelf: 'flex-start',
    gap: 6,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  markedText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.presentText,
  },
  pendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.full,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignSelf: 'flex-start',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.infoMid,
  },
  pendingText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.pendingText,
    flexShrink: 1,
  },
  rejectedBlock: {
    alignSelf: 'stretch',
    gap: 8,
  },
  rejectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.full,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignSelf: 'flex-start',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
  },
  rejectedText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.absentText,
  },
  rejectedReason: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 15,
  },
  bannerGraphicSection: {
    flex: 0.8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mockPhone: {
    width: 86,
    height: 120,
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    borderWidth: 3,
    borderColor: Colors.textPrimary,
    padding: 4,
    position: 'relative',
    justifyContent: 'flex-end',
  },
  mockPhoneCamera: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.textPrimary,
    alignSelf: 'center',
    position: 'absolute',
    top: 4,
  },
  mockPhoneScreen: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: 6,
    marginTop: 8,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mockPhoneHeader: {
    position: 'absolute',
    top: 2,
    right: 2,
  },
  mockFaceCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
  },
  mockPillBtn: {
    backgroundColor: Colors.presentBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  mockPillText: {
    fontSize: 8,
    fontWeight: '800',
    color: Colors.presentText,
  },

  // 4. Section Header
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 1.5,
    marginHorizontal: 24,
    marginBottom: 16,
  },

  // 5. Services Grid styles
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 24,
  },
  serviceCard: {
    width: (width - 52) / 2,
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: 20,
    borderWidth: 1.5,
    borderColor: Colors.border,
    gap: 8,
    ...Shadow.card,
  },
  serviceIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  serviceTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  serviceSubtitle: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },

  // 6. Floating ad promo card
  promoCard: {
    margin: 24,
    marginTop: 0,
    backgroundColor: Colors.primaryDark, // Slate Charcoal background
    borderRadius: Radius.xl,
    padding: 24,
    position: 'relative',
    ...Shadow.strong,
  },
  promoCloseBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    zIndex: 2,
  },
  promoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  promoTitle: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  promoHeading: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
    lineHeight: 20,
  },
  promoDesc: {
    color: Colors.textTertiary,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
  },
});
