import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  AppState,
  AppStateStatus,
  Linking,
  Platform,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Font, Radius, Spacing, Shadow } from '../../theme';

type LocationContextType = {
  isPermissionGranted: boolean | null;
  isGpsEnabled: boolean | null;
  isLoading: boolean;
  requestPermission: () => Promise<void>;
  checkLocationStatus: (background?: boolean) => Promise<void>;
  enableGps: () => Promise<void>;
};

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isPermissionGranted, setIsPermissionGranted] = useState<boolean | null>(null);
  const [isGpsEnabled, setIsGpsEnabled] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const requestPermission = async () => {
    setIsLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      const granted = status === 'granted';
      setIsPermissionGranted(granted);
      
      if (granted) {
        const gps = await Location.hasServicesEnabledAsync();
        setIsGpsEnabled(gps);
      } else {
        setIsGpsEnabled(false);
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const checkLocationStatus = async (background = false) => {
    if (!background) setIsLoading(true);
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      
      if (status === 'undetermined') {
        const reqResult = await Location.requestForegroundPermissionsAsync();
        const granted = reqResult.status === 'granted';
        setIsPermissionGranted(granted);
        if (granted) {
          const gps = await Location.hasServicesEnabledAsync();
          setIsGpsEnabled(gps);
        } else {
          setIsGpsEnabled(false);
        }
      } else {
        const granted = status === 'granted';
        setIsPermissionGranted(granted);
        if (granted) {
          const gps = await Location.hasServicesEnabledAsync();
          setIsGpsEnabled(gps);
        } else {
          setIsGpsEnabled(false);
        }
      }
    } catch (error) {
      console.error('Error checking location status:', error);
    } finally {
      if (!background) setIsLoading(false);
    }
  };

  const enableGps = async () => {
    if (Platform.OS === 'android') {
      try {
        await Location.enableNetworkProviderAsync();
        await checkLocationStatus();
      } catch (error) {
        Linking.openSettings();
      }
    } else {
      Linking.openSettings();
    }
  };

  useEffect(() => {
    checkLocationStatus();

    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        void checkLocationStatus(true);
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      subscription.remove();
    };
  }, []);

  return (
    <LocationContext.Provider
      value={{
        isPermissionGranted,
        isGpsEnabled,
        isLoading,
        requestPermission,
        checkLocationStatus,
        enableGps,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};

export const LocationGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isPermissionGranted, isGpsEnabled, isLoading, enableGps } = useLocation();

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Checking Location Status...</Text>
      </View>
    );
  }

  if (isPermissionGranted === false) {
    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <View style={[styles.iconBox, { backgroundColor: Colors.primaryLight }]}>
            <Ionicons name="location-outline" size={48} color={Colors.primary} />
          </View>
          <Text style={styles.title}>Location Access Required</Text>
          <Text style={styles.description}>
            Lerzo needs your location to verify that you are within the allowed attendance area when checking in or out.
          </Text>
          <TouchableOpacity style={styles.button} onPress={() => Linking.openSettings()}>
            <Text style={styles.buttonText}>Open Settings</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (isGpsEnabled === false) {
    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <View style={[styles.iconBox, { backgroundColor: Colors.warningLight }]}>
            <Ionicons name="warning-outline" size={48} color={Colors.warning} />
          </View>
          <Text style={styles.title}>Location Services Disabled</Text>
          <Text style={styles.description}>
            Location Services are turned off. Please enable GPS to continue.
          </Text>
          <TouchableOpacity style={styles.button} onPress={enableGps}>
            <Text style={styles.buttonText}>Enable GPS</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return <>{children}</>;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    width: '100%',
    maxWidth: 340,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadow.card,
  },
  iconBox: {
    width: 80,
    height: 80,
    borderRadius: Radius.lg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: Font.size.xl,
    fontWeight: Font.weight.black,
    color: Colors.textPrimary,
    fontFamily: Font.family,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  description: {
    fontSize: Font.size.base,
    color: Colors.textSecondary,
    fontFamily: Font.family,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.xl,
  },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 14,
    paddingHorizontal: 28,
    width: '100%',
    alignItems: 'center',
    ...Shadow.strong,
  },
  buttonText: {
    color: Colors.textOnColor,
    fontWeight: Font.weight.bold,
    fontSize: Font.size.base,
    fontFamily: Font.family,
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: Font.size.base,
    color: Colors.textSecondary,
    fontFamily: Font.family,
  },
});
