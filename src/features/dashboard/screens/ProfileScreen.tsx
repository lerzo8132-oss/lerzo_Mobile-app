import React, { useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../auth/useAuthStore';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Font, Radius, Shadow, Spacing } from '../../../theme';
import { formatScheduleTimeRange } from '../../../core/utils/formatDateTime';

export const ProfileScreen = () => {
  const { staff, logout } = useAuthStore();
  const logoutScale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(logoutScale, { toValue: 0.95, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    Animated.spring(logoutScale, { toValue: 1, useNativeDriver: true }).start();
  };

  const initials = (staff?.name || 'S')
    .split(' ')
    .map((w: string) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Custom minimal header */}
      <View style={styles.customHeader}>
        <Text style={styles.headerTitle}>My Profile</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile hero card */}
        <View style={styles.heroCard}>
          <View style={styles.avatarRing}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          </View>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{staff?.role || 'Staff'}</Text>
          </View>
          <Text style={styles.nameText}>{staff?.name || 'Staff Member'}</Text>
          <Text style={styles.emailText}>{staff?.email || '—'}</Text>
        </View>

        {/* Contact Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact Details</Text>

          <View style={styles.infoRow}>
            <View style={[styles.iconBox, { backgroundColor: Colors.infoLight }]}>
              <Ionicons name="mail-outline" size={18} color={Colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Email Address</Text>
              <Text style={styles.infoValue}>{staff?.email || '—'}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <View style={[styles.iconBox, { backgroundColor: Colors.presentBg }]}>
              <Ionicons name="call-outline" size={18} color={Colors.presentText} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Phone Number</Text>
              <Text style={styles.infoValue}>{staff?.phone || '—'}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <View style={[styles.iconBox, { backgroundColor: Colors.accentLight }]}>
              <Ionicons name="calendar-outline" size={18} color={Colors.accent} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Week Off Days</Text>
              <Text style={styles.infoValue}>
                {staff?.week_off_days?.length
                  ? staff.week_off_days.join(', ')
                  : 'Not configured'}
              </Text>
            </View>
          </View>
        </View>

        {/* Assigned Batches */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Assigned Batches</Text>
          {staff?.assigned_batches && staff.assigned_batches.length > 0 ? (
            staff.assigned_batches.map((batch: any, idx: number) => (
              <View key={batch.id}>
                {idx > 0 && <View style={styles.divider} />}
                <View style={styles.batchRow}>
                  <View style={[styles.iconBox, { backgroundColor: Colors.accentLight }]}>
                    <Ionicons name="people-outline" size={18} color={Colors.accent} />
                  </View>
                  <View style={styles.infoContent}>
                    <Text style={styles.batchName}>{batch.name}</Text>
                    <View style={styles.timeRow}>
                      <Ionicons name="time-outline" size={12} color={Colors.textTertiary} />
                      <Text style={styles.batchTime}>
                        {formatScheduleTimeRange(batch.start_time, batch.end_time)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.batchBadge}>
                    <Text style={styles.batchBadgeText}>BATCH</Text>
                  </View>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyBatch}>
              <Ionicons name="people-outline" size={32} color={Colors.textTertiary} />
              <Text style={styles.emptyText}>No batches assigned currently.</Text>
            </View>
          )}
        </View>

        {/* Logout */}
        <Animated.View style={{ transform: [{ scale: logoutScale }] }}>
          <TouchableOpacity
            style={styles.logoutBtn}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            onPress={() => logout()}
            activeOpacity={0.9}
          >
            <Ionicons name="log-out-outline" size={20} color={Colors.white} />
            <Text style={styles.logoutBtnText}>Log Out</Text>
          </TouchableOpacity>
        </Animated.View>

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

  container: { padding: Spacing.base, gap: Spacing.base, paddingBottom: 32 },

  // Hero card
  heroCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius['2xl'],
    paddingVertical: Spacing['2xl'],
    paddingHorizontal: Spacing.xl,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadow.card,
    gap: 6,
  },
  avatarRing: {
    padding: 4,
    borderRadius: Radius.full,
    borderWidth: 3,
    borderColor: Colors.primaryMid,
    marginBottom: 4,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: Colors.white,
    fontSize: 28,
    fontWeight: Font.weight.black,
    fontFamily: Font.family,
  },
  roleBadge: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
    marginTop: 4,
  },
  roleText: {
    fontSize: Font.size.xs,
    fontWeight: Font.weight.black,
    color: Colors.primary,
    fontFamily: Font.family,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  nameText: {
    fontSize: Font.size['2xl'],
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
    marginTop: 4,
    textAlign: 'center',
  },
  emailText: {
    fontSize: Font.size.md,
    color: Colors.textSecondary,
    fontFamily: Font.family,
    fontWeight: Font.weight.medium,
  },

  // Section card
  section: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    paddingVertical: Spacing.base,
    paddingHorizontal: Spacing.base,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadow.card,
    gap: 0,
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
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: 12,
  },
  batchRow: {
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
  infoContent: { flex: 1 },
  infoLabel: {
    fontSize: Font.size.xs,
    color: Colors.textTertiary,
    fontWeight: Font.weight.bold,
    fontFamily: Font.family,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: Font.size.md,
    color: Colors.textPrimary,
    fontWeight: Font.weight.bold,
    fontFamily: Font.family,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginHorizontal: 0,
  },

  // Batch items
  batchName: {
    fontSize: Font.size.md,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  batchTime: {
    fontSize: Font.size.sm,
    color: Colors.textTertiary,
    fontFamily: Font.family,
    fontWeight: Font.weight.medium,
  },
  batchBadge: {
    backgroundColor: Colors.accentLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  batchBadgeText: {
    fontSize: 9,
    fontWeight: Font.weight.black,
    color: Colors.accent,
    fontFamily: Font.family,
    letterSpacing: 0.5,
  },

  emptyBatch: { alignItems: 'center', paddingVertical: 20, gap: 8 },
  emptyText: {
    fontSize: Font.size.sm,
    color: Colors.textTertiary,
    fontFamily: Font.family,
    fontStyle: 'italic',
  },

  // Logout
  logoutBtn: {
    backgroundColor: Colors.absentText,
    borderRadius: Radius.lg,
    paddingVertical: 16,
    paddingHorizontal: Spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    ...Shadow.strong,
  },
  logoutBtnText: {
    color: Colors.white,
    fontWeight: Font.weight.black,
    fontSize: Font.size.base,
    fontFamily: Font.family,
  },
});
