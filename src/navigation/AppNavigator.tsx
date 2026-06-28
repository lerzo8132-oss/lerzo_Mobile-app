import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  Image,
  Platform,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator, DrawerContentScrollView, DrawerItem } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';

import { useAuthStore } from '../features/auth/useAuthStore';
import { PhoneLoginScreen } from '../features/auth/screens/PhoneLoginScreen';
import { DashboardScreen } from '../features/dashboard/screens/DashboardScreen';
import { CheckInScreen } from '../features/attendance/screens/CheckInScreen';
import { BatchesScreen } from '../features/students/screens/BatchesScreen';
import { StudentAttendanceScreen } from '../features/students/screens/StudentAttendanceScreen';
import { LeaveScreen } from '../features/leave/screens/LeaveScreen';
import { MyAttendanceScreen } from '../features/attendance/screens/MyAttendanceScreen';
import { CorrectionRequestScreen } from '../features/attendance/screens/CorrectionRequestScreen';
import { ReattendanceRequestScreen } from '../features/attendance/screens/ReattendanceRequestScreen';
import { ProfileScreen } from '../features/dashboard/screens/ProfileScreen';
import { ReportsScreen } from '../features/dashboard/screens/ReportsScreen';
import { Colors, Font, Radius, Spacing } from '../theme';

const LERZO_LOGO = require('../../assets/images/lerzo_logo.png');
const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

// ─── Drawer Menu Items ────────────────────────────────────────────────────────
const MENU_ITEMS = [
  { label: 'Dashboard',      icon: 'grid-outline',           screen: 'Dashboard' },
  { label: 'My Attendance',  icon: 'calendar-outline',       screen: 'My Attendance' },
  { label: 'My Students',    icon: 'people-outline',         screen: 'My Students' },
  { label: 'Reports',        icon: 'bar-chart-outline',      screen: 'Reports' },
  { label: 'Leave Requests', icon: 'document-text-outline',  screen: 'Leave Requests' },
  { label: 'Profile',        icon: 'person-circle-outline',  screen: 'Profile' },
];

// ─── Custom Drawer Content ────────────────────────────────────────────────────
const DrawerContent = ({ navigation, state }: any) => {
  const logout = useAuthStore((s) => s.logout);
  const currentRoute = state?.routeNames?.[state?.index] ?? '';

  return (
    <DrawerContentScrollView
      contentContainerStyle={styles.drawerScroll}
      showsVerticalScrollIndicator={false}
    >
      {/* Brand header */}
      <View style={styles.drawerBrand}>
        <View style={styles.drawerLogoBox}>
          <Image source={LERZO_LOGO} style={styles.drawerLogoImage} />
        </View>
        <View>
          <Text style={styles.drawerAppName}>Lerzo</Text>
          <Text style={styles.drawerTagline}>Staff Attendance</Text>
        </View>
      </View>
      {/* Nav items */}
      <View style={styles.drawerNav}>
        {MENU_ITEMS.map(({ label, icon, screen }) => {
          const isActive = currentRoute === screen;
          return (
            <TouchableOpacity
              key={label}
              style={[styles.drawerItem, isActive && styles.drawerItemActive]}
              onPress={() => navigation.navigate(screen)}
              activeOpacity={0.7}
            >
              <View style={[styles.drawerItemIcon, isActive && styles.drawerItemIconActive]}>
                <Ionicons
                  name={icon as any}
                  size={18}
                  color={isActive ? Colors.primary : Colors.textSecondary}
                />
              </View>
              <Text style={[styles.drawerItemLabel, isActive && styles.drawerItemLabelActive]}>
                {label}
              </Text>
              {isActive && <View style={styles.drawerActiveDot} />}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Footer logout */}
      <View style={styles.drawerFooter}>
        <View style={styles.drawerDivider} />
        <TouchableOpacity
          style={styles.logoutRow}
          onPress={async () => await logout()}
          activeOpacity={0.7}
        >
          <View style={styles.logoutIcon}>
            <Ionicons name="log-out-outline" size={18} color={Colors.primary} />
          </View>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>
    </DrawerContentScrollView>
  );
};

// ─── App Drawer Navigator ─────────────────────────────────────────────────────
const AppDrawer = () => {
  return (
    <Drawer.Navigator
      initialRouteName="Dashboard"
      drawerContent={(props) => <DrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerStyle: {
          backgroundColor: Colors.white,
          width: 280,
          borderTopRightRadius: Radius.xl,
          borderBottomRightRadius: Radius.xl,
        },
      }}
    >
      <Drawer.Screen name="Dashboard"     component={DashboardScreen}    options={{ title: 'Dashboard' }} />
      <Drawer.Screen name="My Attendance" component={MyAttendanceScreen} />
      <Drawer.Screen name="My Students"   component={BatchesScreen} />
      <Drawer.Screen name="Reports"       component={ReportsScreen} />
      <Drawer.Screen name="Leave Requests" component={LeaveScreen} />
      <Drawer.Screen name="Profile"       component={ProfileScreen} />

      {/* Hidden screens — not in drawer */}
      <Drawer.Screen
        name="CheckIn"
        component={CheckInScreen}
        options={{ drawerItemStyle: { display: 'none' }, title: 'Take Selfie' }}
      />
      <Drawer.Screen
        name="CorrectionRequest"
        component={CorrectionRequestScreen}
        options={{ drawerItemStyle: { display: 'none' }, title: 'Regularisation Request' }}
      />
      <Drawer.Screen
        name="ReattendanceRequest"
        component={ReattendanceRequestScreen}
        options={{ drawerItemStyle: { display: 'none' }, title: 'Re-Attendance Request' }}
      />
      <Drawer.Screen
        name="StudentAttendance"
        component={StudentAttendanceScreen}
        options={{ drawerItemStyle: { display: 'none' }, title: 'Student Attendance' }}
      />
    </Drawer.Navigator>
  );
};

// ─── Root Navigator ───────────────────────────────────────────────────────────
export const AppNavigator = () => {
  const { isAuthenticated, isLoading, restoreSession } = useAuthStore();

  useEffect(() => { restoreSession(); }, []);

  if (isLoading) {
    return (
      <View style={styles.splashScreen}>
        <Image source={LERZO_LOGO} style={styles.splashImage} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <>
            <Stack.Screen name="Login"          component={PhoneLoginScreen} />
          </>
        ) : (
          <Stack.Screen name="AppDrawer" component={AppDrawer} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  // Loading
  loadingScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.bg,
  },
  loadingCard: {
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    paddingHorizontal: 48,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  loadingLogo: {
    width: 64,
    height: 64,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  loadingLogoText: {
    color: Colors.white,
    fontSize: 28,
    fontWeight: '900',
    fontFamily: Font.family,
  },
  splashScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.bg,
  },
  splashImage: {
    width: 140,
    height: 140,
    resizeMode: 'contain',
  },
  loadingLogoImage: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
  },
  loadingAppName: {
    fontSize: Font.size.xl,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
  },

  // Header
  headerMenuBtnLeft: {
    marginLeft: Spacing.base,
    padding: Spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerRightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: Spacing.base,
    gap: Spacing.md,
  },
  headerSearchBtn: {
    padding: Spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6', // light grey background matching scan button
    borderRadius: Radius.xl,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: '#ECEDF2',
  },
  headerPillBtnText: {
    color: Colors.textPrimary,
    fontWeight: Font.weight.bold,
    fontSize: Font.size.md,
    fontFamily: Font.family,
  },

  // Drawer
  drawerScroll: {
    flex: 1,
    paddingTop: 0,
  },
  drawerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing['2xl'],
    paddingBottom: Spacing.lg,
  },
  drawerLogoBox: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  drawerLogoImage: {
    width: 36,
    height: 36,
    resizeMode: 'contain',
  },
  drawerLogoText: {
    color: Colors.white,
    fontSize: 22,
    fontWeight: '900',
    fontFamily: Font.family,
  },
  drawerAppName: {
    fontSize: Font.size.xl,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
    lineHeight: 24,
  },
  drawerTagline: {
    fontSize: Font.size.xs,
    fontWeight: Font.weight.medium,
    color: Colors.textTertiary,
    fontFamily: Font.family,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  drawerDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.base,
  },
  drawerNav: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: 2,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    position: 'relative',
  },
  drawerItemActive: {
    backgroundColor: Colors.primaryLight,
  },
  drawerItemIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  drawerItemIconActive: {
    backgroundColor: Colors.primaryMid,
  },
  drawerItemLabel: {
    flex: 1,
    fontSize: Font.size.md,
    fontWeight: Font.weight.medium,
    color: Colors.textSecondary,
    fontFamily: Font.family,
  },
  drawerItemLabelActive: {
    fontWeight: Font.weight.bold,
    color: Colors.primary,
  },
  drawerActiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  drawerFooter: {
    marginTop: 'auto',
    paddingBottom: Spacing['2xl'],
  },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    marginTop: Spacing.sm,
  },
  logoutIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutText: {
    fontSize: Font.size.md,
    fontWeight: Font.weight.bold,
    color: Colors.primary,
    fontFamily: Font.family,
  },
});