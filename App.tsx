import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './src/navigation/AppNavigator';
import { LocationProvider } from './src/core/location/LocationContext';
import { useAuthStore } from './src/features/auth/useAuthStore';
import 'react-native-gesture-handler';

export default function App() {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void useAuthStore.getState().onAppForeground();
      }
    });
    return () => subscription.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" translucent={true} backgroundColor="transparent" />
      <LocationProvider>
        <AppNavigator />
      </LocationProvider>
    </SafeAreaProvider>
  );
}
