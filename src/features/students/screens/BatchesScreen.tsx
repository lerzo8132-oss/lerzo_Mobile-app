import React, { useEffect, useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiClient } from '../../../core/network/apiClient';
import { ENDPOINTS } from '../../../config/api';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Font, Radius, Shadow, Spacing } from '../../../theme';
import { formatScheduleTimeRange } from '../../../core/utils/formatDateTime';

interface Batch {
  id: number;
  name: string;
  start_time: string;
  end_time: string;
  student_count?: number;
  course_name?: string | null;
}

// Premium accent colors for batch cards — Slate/Navy cycling palette
const CARD_ACCENTS = [
  { bg: Colors.primaryLight, dot: Colors.primary,  icon: Colors.primaryMid },
  { bg: '#F1F5F9', dot: Colors.textSecondary,   icon: Colors.surfaceAlt },
  { bg: Colors.infoLight, dot: Colors.info,     icon: Colors.infoMid },
  { bg: Colors.accentLight, dot: Colors.accent,  icon: Colors.accentMid },
];

const BatchCard = ({
  item,
  index,
  navigation,
  listAnim,
}: {
  item: Batch;
  index: number;
  navigation: any;
  listAnim: Animated.Value;
}) => {
  const accent = CARD_ACCENTS[index % CARD_ACCENTS.length];
  const scaleVal = useRef(new Animated.Value(1)).current;
  const translateY = listAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [40 + index * 10, 0],
  });
  const opacity = listAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <Animated.View style={{ transform: [{ translateY }, { scale: scaleVal }], opacity }}>
      <TouchableOpacity
        style={styles.card}
        onPressIn={() =>
          Animated.spring(scaleVal, { toValue: 0.975, useNativeDriver: true, tension: 200, friction: 12 }).start()
        }
        onPressOut={() =>
          Animated.spring(scaleVal, { toValue: 1, useNativeDriver: true, tension: 200, friction: 12 }).start()
        }
        onPress={() => navigation.navigate('StudentAttendance', { batch: item })}
        activeOpacity={1}
      >
        <View style={[styles.cardAccentBar, { backgroundColor: accent.dot }]} />

        <View style={styles.cardBody}>
          <View style={styles.cardTopRow}>
            <View style={[styles.cardIconBox, { backgroundColor: accent.icon }]}> 
              <Ionicons name="people" size={18} color={accent.dot} />
            </View>
            {item.student_count !== undefined && (
              <View style={[styles.countPill, { backgroundColor: accent.bg }]}> 
                <Text style={[styles.countNum, { color: accent.dot }]}>{item.student_count}</Text>
                <Text style={[styles.countLabel, { color: accent.dot }]}>students</Text>
              </View>
            )}
          </View>

          <Text style={styles.batchName}>{item.name}</Text>

          <View style={styles.metaBlock}>
            {item.course_name && (
              <View style={styles.metaRow}>
                <Ionicons name="book-outline" size={13} color={Colors.textTertiary} />
                <Text style={styles.metaText}>{item.course_name}</Text>
              </View>
            )}
            <View style={styles.metaRow}>
              <Ionicons name="time-outline" size={13} color={Colors.textTertiary} />
              <Text style={styles.metaText}>{formatScheduleTimeRange(item.start_time, item.end_time)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.arrowBox}>
          <Ionicons name="chevron-forward" size={16} color={Colors.textTertiary} />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

export const BatchesScreen = ({ navigation }: { navigation: any }) => {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]       = useState<string | null>(null);

  const listAnim = useRef(new Animated.Value(0)).current;

  const fetchBatches = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get(ENDPOINTS.BATCHES);
      if (res.data.success) {
        setBatches(res.data.batches);
        Animated.spring(listAnim, {
          toValue: 1,
          tension: 60,
          friction: 9,
          useNativeDriver: true,
        }).start();
      } else {
        setError(res.data.error || 'Failed to load batches');
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Network error. Check your connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBatches();
  }, []);

  const renderBatch = ({ item, index }: { item: Batch; index: number }) => (
    <BatchCard item={item} index={index} navigation={navigation} listAnim={listAnim} />
  );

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
        <Text style={styles.headerTitle}>My Students</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading && !refreshing ? (
        <View style={styles.centreBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading your batches…</Text>
        </View>
      ) : (
        <>
          {/* Summary sub-header */}
          <View style={styles.pageHeader}>
            <View>
              <Text style={styles.pageSubtitle}>
                {batches.length} active batch{batches.length !== 1 ? 'es' : ''} assigned
              </Text>
            </View>
            <View style={styles.batchCountBadge}>
              <Text style={styles.batchCountText}>{batches.length}</Text>
            </View>
          </View>

          {/* Error banner */}
          {error && (
            <View style={styles.errorBox}>
              <Ionicons name="wifi-outline" size={16} color={Colors.primary} />
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity onPress={() => fetchBatches()} style={styles.retryBtn} activeOpacity={0.7}>
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            </View>
          )}

          {!error && batches.length === 0 ? (
            <View style={styles.emptyBox}>
              <View style={styles.emptyIllustration}>
                <Ionicons name="folder-open-outline" size={40} color={Colors.textTertiary} />
              </View>
              <Text style={styles.emptyTitle}>No Batches Yet</Text>
              <Text style={styles.emptyText}>No active batches are assigned to you right now.</Text>
            </View>
          ) : (
            <FlatList
              data={batches}
              keyExtractor={(item) => String(item.id)}
              renderItem={renderBatch}
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => fetchBatches(true)}
                  tintColor={Colors.primary}
                  colors={[Colors.primary]}
                />
              }
            />
          )}
        </>
      )}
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
  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.white,
    borderBottomWidth: 1.5,
    borderBottomColor: Colors.border,
  },
  pageSubtitle: {
    fontSize: Font.size.base,
    fontWeight: '700',
    color: Colors.textSecondary,
    fontFamily: Font.family,
  },
  batchCountBadge: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  batchCountText: {
    fontSize: Font.size.md,
    fontWeight: Font.weight.black,
    color: Colors.primary,
    fontFamily: Font.family,
  },
  list: { padding: Spacing.base, gap: 12, paddingBottom: 32 },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadow.card,
  },
  cardAccentBar: {
    width: 4,
    alignSelf: 'stretch',
  },
  cardBody: {
    flex: 1,
    padding: Spacing.base,
    gap: 8,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  countPill: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  countNum: {
    fontSize: Font.size.md,
    fontWeight: Font.weight.black,
    fontFamily: Font.family,
  },
  countLabel: {
    fontSize: Font.size.xs,
    fontWeight: Font.weight.medium,
    fontFamily: Font.family,
  },
  batchName: {
    fontSize: Font.size.base,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },
  metaBlock: { gap: 4 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: Font.size.sm,
    color: Colors.textSecondary,
    fontFamily: Font.family,
    fontWeight: Font.weight.medium,
  },
  arrowBox: {
    paddingRight: Spacing.md,
    paddingLeft: Spacing.xs,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: Spacing.base,
    backgroundColor: Colors.absentBg,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.primaryMid,
  },
  errorText: {
    flex: 1,
    fontSize: Font.size.sm,
    color: Colors.absentText,
    fontFamily: Font.family,
  },
  retryBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
  },
  retryText: {
    color: Colors.white,
    fontWeight: Font.weight.bold,
    fontSize: Font.size.sm,
    fontFamily: Font.family,
  },
  centreBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: Font.size.md, color: Colors.textSecondary, fontFamily: Font.family },
  emptyBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingHorizontal: 40 },
  emptyIllustration: {
    width: 80,
    height: 80,
    borderRadius: Radius.xl,
    backgroundColor: Colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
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
    textAlign: 'center',
    fontFamily: Font.family,
    lineHeight: 20,
  },
});
