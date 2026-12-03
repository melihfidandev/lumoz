import '@/i18n';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useMMKVBoolean } from 'react-native-mmkv';

import { FirstLaunchGoldCheck } from '@/components/sheets/WelcomeBackSheet';
import { ForceUpdateScreen, MaintenanceScreen } from '@/components/system/GateScreens';
import { SplashTransition } from '@/components/system/Splash';
import { useAppGate } from '@/data/appConfig';
import { useRealtimeSync } from '@/data/realtime';
import { startSession } from '@/lib/session';
import { storage, StorageKeys } from '@/lib/storage';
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

/** 11a/11b cevabı en fazla bu kadar beklenir; gelmezse uygulama açılır (internet yok vb.). */
const GATE_WAIT_MS = 3000;

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.black }}>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

function App() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const gate = useAppGate();
  const [waited, setWaited] = useState(false);
  const [onboarded] = useMMKVBoolean(StorageKeys.onboardingDone, storage);
  const ready = (fontsLoaded || fontError !== null) && (gate.settled || waited);

  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), GATE_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

  const done = onboarded === true;
  return (
    <>
      <StatusBar style="light" />
      <SplashTransition>
        {/* 11a / 11b tam ekran, kapanmaz: uygulamanın yerine geçer. */}
        {gate.gate === 'update' ? (
          <ForceUpdateScreen config={gate.config} />
        ) : gate.gate === 'maintenance' ? (
          <MaintenanceScreen config={gate.config} checking={gate.checking} onRetry={gate.retry} />
        ) : (
          <AppStack done={done} />
        )}
      </SplashTransition>
    </>
  );
}

function AppStack({ done }: { done: boolean }) {
  return (
    <>
      <RealtimeSync />
      {done ? <FirstLaunchGoldCheck /> : null}
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.black },
        }}
      >
        <Stack.Protected guard={!done}>
          <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
        </Stack.Protected>
        <Stack.Protected guard={done}>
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
        </Stack.Protected>
      </Stack>
    </>
  );
}
