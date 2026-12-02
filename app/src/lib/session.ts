import { AppState } from 'react-native';

import { supabase } from './supabase';

/**
 * Her kullanıcının bir oturumu olmalı: kayıt yok, ilk açılışta sessizce anonim hesap açılır
 * (KARARLAR.md §5 Profil ve hesap). Apple/Google sonradan bu hesaba bağlanır.
 *
 * Kural: kayıtlı oturum okunurken HATA olursa (ör. internet yok, token yenilenemedi)
 * yeni anonim hesap AÇILMAZ. Açılsaydı eski hesap ve kredileri kaybolurdu.
 * Uygulama ön plana her döndüğünde tekrar denenir.
 */

let inFlight: Promise<void> | null = null;
let hasSession = false;

async function ensureSession(): Promise<void> {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    if (__DEV__) console.warn('[session] kayıtlı oturum okunamadı:', error.message);
    return;
  }

  if (data.session === null) {
    const { error: signInError } = await supabase.auth.signInAnonymously();
    if (signInError) {
      if (__DEV__) console.warn('[session] anonim giriş başarısız:', signInError.message);
      return;
    }
    if (__DEV__) console.log('[session] yeni anonim hesap açıldı');
  } else if (__DEV__) {
    console.log('[session] kayıtlı oturum yüklendi:', data.session.user.id.slice(0, 8));
  }
  hasSession = true;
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

  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') hasSession = false;
  });

  AppState.addEventListener('change', (state) => {
    if (state === 'active' && !hasSession) void ensureSessionOnce();
  });
}
