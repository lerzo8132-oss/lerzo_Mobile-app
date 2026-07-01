import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { DrawerActions } from '@react-navigation/native';
import { apiClient } from '../../../core/network/apiClient';
import { ENDPOINTS } from '../../../config/api';
import { useLocation } from '../../../core/location/LocationContext';
import { Colors, Font, Radius, Spacing, Shadow } from '../../../theme';
import { formatAttendanceTime } from '../../../core/utils/formatDateTime';
import { Ionicons } from '@expo/vector-icons';

export const CheckInScreen = ({ navigation }: { navigation: any }) => {
  const [submitting, setSubmitting] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const { isPermissionGranted, isGpsEnabled, requestPermission, checkLocationStatus } = useLocation();
  const cameraRef = useRef<CameraView>(null);

  useEffect(() => {
    void requestCameraPermission();
    void requestPermission();
  }, []);

  const ensureLocationReady = async () => {
    await checkLocationStatus(true);
    const { status } = await Location.getForegroundPermissionsAsync();
    if (status !== 'granted') {
      const req = await Location.requestForegroundPermissionsAsync();
      if (req.status !== 'granted') {
        Alert.alert(
          'Location Required',
          'Allow location access to verify you are inside the office attendance area.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
          ],
        );
        return false;
      }
    }
    const gpsEnabled = await Location.hasServicesEnabledAsync();
    if (!gpsEnabled) {
      Alert.alert(
        'GPS Required',
        'Turn on location services (GPS) before marking attendance.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ],
      );
      return false;
    }
    return true;
  };

  const handleCaptureAndSubmit = async () => {
    if (!cameraRef.current || submitting) return;

    const ready = await ensureLocationReady();
    if (!ready) return;

    setSubmitting(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.6, base64: false });
      if (!photo) {
        Alert.alert('Capture Error', 'Failed to capture selfie.');
        return;
      }

      let loc;
      try {
        loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Highest,
          mayShowUserSettingsDialog: true,
        });
      } catch {
        Alert.alert(
          'GPS Error',
          'Could not read your current location. Move closer to a window or outdoors and try again.',
        );
        return;
      }

      const formData = new FormData();
      formData.append('latitude', String(loc.coords.latitude));
      formData.append('longitude', String(loc.coords.longitude));
      formData.append('device_info', Platform.OS);
      formData.append('image', {
        uri: photo.uri,
        name: 'selfie.jpg',
        type: 'image/jpeg',
      } as any);

      const response = await apiClient.post(ENDPOINTS.CHECK_IN, formData);

      if (response.data.success) {
        Alert.alert(
          'Attendance Marked',
          `Attendance marked successfully${response.data.time ? ` at ${formatAttendanceTime(response.data.time, { date: new Date() })}` : ''}.`,
          [{ text: 'OK', onPress: () => navigation.dispatch(DrawerActions.jumpTo('My Attendance')) }],
        );
      } else {
        Alert.alert(
          'Attendance Rejected',
          response.data.error || response.data.message || 'You are outside the allowed attendance area.',
        );
      }
    } catch (err: any) {
      const errMsg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        err.message ||
        'Could not mark attendance. Please try again.';
      Alert.alert('Attendance Failed', errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const hasCamera = cameraPermission?.granted;
  const hasLocation = isPermissionGranted && isGpsEnabled;

  if (!hasCamera || !hasLocation) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.customHeader}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.headerBackBtn}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Permissions</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.permissionBox}>
          <Text style={styles.permissionTitle}>Camera & Location Access</Text>
          <Text style={styles.permissionText}>
            Attendance marking requires camera permission for a selfie and location permission to verify you are inside the allowed office radius.
          </Text>
          {!hasCamera ? (
            <TouchableOpacity style={styles.permissionBtn} onPress={() => void requestCameraPermission()}>
              <Text style={styles.permissionBtnText}>Enable Camera</Text>
            </TouchableOpacity>
          ) : null}
          {!hasLocation ? (
            <TouchableOpacity style={styles.permissionBtn} onPress={() => void requestPermission()}>
              <Text style={styles.permissionBtnText}>Enable Location</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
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

      <View style={styles.cameraWrapper}>
        <CameraView ref={cameraRef} style={styles.camera} facing="front" />
        <View style={styles.cameraOverlay}>
          <Text style={styles.cameraHint}>Look straight at the camera</Text>
          {submitting ? (
            <ActivityIndicator color={Colors.white} size="large" style={styles.spinner} />
          ) : (
            <TouchableOpacity style={styles.captureBtn} onPress={() => void handleCaptureAndSubmit()}>
              <View style={styles.captureBtnInner} />
            </TouchableOpacity>
          )}
        </View>
      </View>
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
  permissionBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, gap: 20 },
  permissionTitle: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary, fontFamily: Font.family },
  permissionText: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, fontFamily: Font.family },
  permissionBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 14, ...Shadow.strong },
  permissionBtnText: { color: Colors.textOnColor, fontWeight: '700', fontSize: 15, fontFamily: Font.family },
  cameraWrapper: { flex: 1, position: 'relative', backgroundColor: '#000' },
  camera: { flex: 1 },
  cameraOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 60,
    gap: 24,
  },
  cameraHint: { color: Colors.white, fontSize: 16, fontWeight: '600', backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, fontFamily: Font.family },
  captureBtn: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: Colors.white },
  captureBtnInner: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.white },
  spinner: { marginBottom: 20 },
});
