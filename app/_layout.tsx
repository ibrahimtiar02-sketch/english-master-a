import React, { useEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DeviceInfoProNative } from '@modules/device-info';
import { cleanupExpiredRecords, getDatabase } from '@/database/client';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/hooks/useAppTheme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 2500,
      refetchOnWindowFocus: false,
      gcTime: 5 * 60 * 1000,
    },
  },
});

export default function RootLayout() {
  const hydrate = useSettingsStore((s) => s.hydrate);
  const retentionDays = useSettingsStore((s) => s.retentionDays);
  const { theme, language } = useAppTheme();
  const ar = language === 'ar';

  useEffect(() => {
    async function bootstrap() {
      await getDatabase();
      await hydrate();
      await cleanupExpiredRecords(retentionDays);
    }
    void bootstrap();
  }, [hydrate, retentionDays]);

  // Battery optimization: pause React Query polling & stop active sensors when app goes to background
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status: AppStateStatus) => {
      focusManager.setFocused(status === 'active');
      if (status !== 'active') {
        try {
          DeviceInfoProNative.stopSensorStream();
        } catch {
          // Ignore if module not initialized
        }
        void DeviceInfoProNative.setFlashlight(false).catch(() => undefined);
      }
    });
    return () => subscription.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: theme.colors.surface },
            headerTintColor: theme.colors.textPrimary,
            contentStyle: { backgroundColor: theme.colors.background },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="doctor" options={{ title: ar ? 'طبيب الجهاز الذكي AI' : 'Device Doctor AI' }} />
          <Stack.Screen name="settings" options={{ title: ar ? 'الإعدادات' : 'Settings' }} />
          <Stack.Screen name="search" options={{ title: ar ? 'البحث الشامل' : 'Global Search' }} />
          <Stack.Screen name="favorites" options={{ title: ar ? 'المفضلة' : 'Favorites' }} />
          <Stack.Screen name="monitoring" options={{ title: ar ? 'مركز المراقبة الحية' : 'Live Monitoring Center' }} />
          <Stack.Screen name="about" options={{ title: ar ? 'حول التطبيق' : 'About & Developer' }} />
          <Stack.Screen name="privacy" options={{ title: ar ? 'سياسة الخصوصية' : 'Privacy Policy' }} />
          <Stack.Screen name="permissions" options={{ title: ar ? 'إدارة الصلاحيات' : 'Permissions Manager' }} />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
