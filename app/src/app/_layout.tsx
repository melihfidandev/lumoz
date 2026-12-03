import '@/i18n';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useRealtimeSync } from '@/data/realtime';
import { startSession } from '@/lib/session';
import { colors, fontAssets } from '@/theme';

// Fontlar yüklenene kadar splash ekranda kalsın (modül seviyesinde çağrılmalı).
SplashScreen.preventAutoHideAsync();

// Anonim oturum arka planda açılır/yüklenir; arayüzü bekletmez.
startSession();

const queryClient = new QueryClient();

/** Kullanıcıya ait canlı değişiklikleri (bakiye vb.) dinler. QueryClientProvider'ın içinde olmalı. */
function RealtimeSync() {
  useRealtimeSync();
  return null;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.black }}>
      <QueryClientProvider client={queryClient}>
        <RealtimeSync />
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.black },
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="looks" />
          <Stack.Screen name="effect/[slug]" />
          <Stack.Screen name="shoot/[slug]" />
          <Stack.Screen
            name="camera"
            options={{
              presentation: 'fullScreenModal',
              contentStyle: { backgroundColor: '#000' },
            }}
          />
          <Stack.Screen name="shot/[id]" />
          <Stack.Screen name="shots/[id]" />
          <Stack.Screen name="edit/[id]" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="quick-edit" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="my-plan" />
          <Stack.Screen name="paywall" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="gold-welcome" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
          <Stack.Screen
            name="new-shot"
            options={{
              presentation: 'formSheet',
              sheetGrabberVisible: true,
              sheetAllowedDetents: 'fitToContents',
              sheetCornerRadius: 28,
              contentStyle: { backgroundColor: colors.surface },
            }}
          />
          <Stack.Screen
            name="language"
            options={{
              presentation: 'formSheet',
              sheetGrabberVisible: true,
              sheetAllowedDetents: 'fitToContents',
            }}
          />
        </Stack>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
