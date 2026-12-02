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
