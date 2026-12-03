import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';
import { create } from 'zustand';

import { supabase } from './supabase';

/**
 * Her kullanıcının bir oturumu olmalı: kayıt yok, ilk açılışta sessizce anonim hesap açılır
 * (KARARLAR.md §5 Profil ve hesap). Apple/Google sonradan bu hesaba bağlanır.
 *
 * Kural: kayıtlı oturum okunurken HATA olursa (ör. internet yok, token yenilenemedi)
 * yeni anonim hesap AÇILMAZ. Açılsaydı eski hesap ve kredileri kaybolurdu.
 * Uygulama ön plana her döndüğünde tekrar denenir.
 */

type SessionState = { userId: string | null };

const useSessionStore = create<SessionState>(() => ({ userId: null }));

/** Oturum hazırsa kullanıcı kimliği, değilse null. Veri sorguları buna göre başlar. */
export const useUserId = () => useSessionStore((state) => state.userId);

/** Hook dışından (ör. yükleme sırasında) anlık kullanıcı kimliği. */
export const getUserId = () => useSessionStore.getState().userId;

let inFlight: Promise<void> | null = null;

async function ensureSession(): Promise<void> {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    if (__DEV__) console.warn('[session] kayıtlı oturum okunamadı:', error.message);
    return;
  }

  if (data.session) {
    useSessionStore.setState({ userId: data.session.user.id });
    return;
  }

  const { data: signIn, error: signInError } = await supabase.auth.signInAnonymously();
  if (signInError || !signIn.user) {
    if (__DEV__) console.warn('[session] anonim giriş başarısız:', signInError?.message);
    return;
  }
  if (__DEV__) console.log('[session] yeni anonim hesap açıldı');
  useSessionStore.setState({ userId: signIn.user.id });
}

function ensureSessionOnce(): Promise<void> {
  inFlight ??= ensureSession().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

let started = false;

/** Kök layout'ta bir kez çağrılır. */
export function startSession(): void {
  if (started) return;
  started = true;

  void ensureSessionOnce();

  supabase.auth.onAuthStateChange((_event, session) => {
    useSessionStore.setState({ userId: session?.user.id ?? null });
  });

  AppState.addEventListener('change', (state) => {
    if (state === 'active' && useSessionStore.getState().userId === null) void ensureSessionOnce();
  });
}

/**
 * Hesap silindikten sonra (10c): yeni misafir hesabı açılır. Eski oturum zaten geçersiz;
 * yeni oturum saklananın üzerine yazılır.
 */
export async function startFreshGuest(): Promise<void> {
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) throw error ?? new Error('anonymous_sign_in_failed');
  useSessionStore.setState({ userId: data.user.id });
  await supabase.realtime.setAuth();
}

// ---------------------------------------------------------------------------
// SADECE GELİŞTİRME (Profil › Developer): ilk açılış hâllerini (boş galeri vb.) denemek için
// geçici yeni misafir hesabına geçip eski hesaba dönmek. Eski hesabın yenileme anahtarı
// Keychain'de saklanır.
// DİKKAT: signOut KULLANILMAZ — scope 'local' bile sunucuda anahtarı iptal eder ve eski
// hesaba bir daha dönülemez. Yeni oturum, saklanan oturumun üzerine yazılır.
// ---------------------------------------------------------------------------

const DEV_PREVIOUS_KEY = 'dev.previousRefreshToken';

export async function devHasPreviousAccount(): Promise<boolean> {
  return (await SecureStore.getItemAsync(DEV_PREVIOUS_KEY)) !== null;
}

export async function devSwitchToNewGuest(): Promise<void> {
  const { data } = await supabase.auth.getSession();
  // Zaten geçici hesaptaysak asıl hesabın anahtarını ezme.
  if (data.session && !(await devHasPreviousAccount())) {
    await SecureStore.setItemAsync(DEV_PREVIOUS_KEY, data.session.refresh_token);
  }
  const { error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  await supabase.realtime.setAuth();
}

export async function devRestorePreviousAccount(): Promise<void> {
  const refreshToken = await SecureStore.getItemAsync(DEV_PREVIOUS_KEY);
  if (!refreshToken) return;
  const { error } = await supabase.auth.refreshSession({ refresh_token: refreshToken });
  if (error) {
    // Anahtar sunucuda geçersizse saklamanın anlamı yok; ağ hatasında sakla, tekrar denenir.
    if (!isAuthRetryableFetchError(error)) await SecureStore.deleteItemAsync(DEV_PREVIOUS_KEY);
    // Reddedilen yenileme o anki oturumu da siler; kullanıcı oturumsuz kalmasın.
    if (getUserId() === null) await ensureSessionOnce();
    throw error;
  }
  await supabase.realtime.setAuth();
  await SecureStore.deleteItemAsync(DEV_PREVIOUS_KEY);
}
