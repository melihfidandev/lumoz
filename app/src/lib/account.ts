import * as Notifications from 'expo-notifications';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useMMKVBoolean, useMMKVString } from 'react-native-mmkv';

import { startFreshGuest } from './session';
import { storage, StorageKeys } from './storage';
import { supabase } from './supabase';

// ---------------------------------------------------------------------------
// 09b · Kod kullan
// ---------------------------------------------------------------------------

export type RedeemError = 'invalid_code' | 'code_used_up' | 'code_already_used' | 'too_many_attempts' | 'network';

export type Redeemed = {
  code: string;
  credits: number;
  balanceBefore: number;
  balanceAfter: number;
  /** Bilet numarası (09c "NO. 004217"). */
  number: number;
};

export type RedeemResult = { ok: true; redeemed: Redeemed } | { ok: false; error: RedeemError };

const REDEEM_ERRORS: readonly RedeemError[] = [
  'invalid_code',
  'code_used_up',
  'code_already_used',
  'too_many_attempts',
];

const isRedeemError = (value: unknown): value is RedeemError => REDEEM_ERRORS.some((e) => e === value);

const num = (value: unknown): number => (typeof value === 'number' ? value : 0);

/** Kodlar büyük harf, boşluksuz (sunucu da aynısını yapar; Türkçe İ/ı dahil). */
export function normalizeCode(input: string): string {
  return input
    .replace(/ı/g, 'I')
    .replace(/i/g, 'I')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
}

export async function redeemCode(code: string): Promise<RedeemResult> {
  const { data, error } = await supabase.rpc('redeem_code', { p_code: code });
  if (error || typeof data !== 'object' || data === null || Array.isArray(data)) return { ok: false, error: 'network' };
  if (data.ok !== true) return { ok: false, error: isRedeemError(data.error) ? data.error : 'invalid_code' };
  return {
    ok: true,
    redeemed: {
      code: typeof data.code === 'string' ? data.code : code,
      credits: num(data.credits),
      balanceBefore: num(data.balance_before),
      balanceAfter: num(data.balance_after),
      number: num(data.number),
    },
  };
}

// ---------------------------------------------------------------------------
// 10c · Hesap silme
// ---------------------------------------------------------------------------

/**
 * Hesabı ve fotoğrafları sunucuda siler, cihazdaki hesaba ait izleri temizler, yeni misafir açar.
 * `clearCache` yeni oturumdan ÖNCE çağrılır: sonra çağrılsa yeni hesabın başlamış sorgularını siler.
 */
export async function deleteAccount(clearCache: () => void): Promise<void> {
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
  if (error) throw error;
  for (const key of [StorageKeys.seenShots, StorageKeys.devLinkedProvider, StorageKeys.devSubscription]) {
    storage.remove(key);
  }
  clearCache();
  await startFreshGuest();
}

// ---------------------------------------------------------------------------
// 09d · Apple / Google bağlama. GEÇİCİ taklit: gerçek giriş entegrasyon fazında
// (expo-apple-authentication + google-signin → supabase linkIdentity).
// ---------------------------------------------------------------------------

export type Provider = 'apple' | 'google';

const isProvider = (value: string | undefined): value is Provider => value === 'apple' || value === 'google';

export function useLinkedProvider(): Provider | null {
  const [value] = useMMKVString(StorageKeys.devLinkedProvider, storage);
  return isProvider(value) ? value : null;
}

export async function connectAccount(provider: Provider): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  storage.set(StorageKeys.devLinkedProvider, provider);
}

/** SADECE GELİŞTİRME: bağlantıyı kaldır (misafir hâlini tekrar denemek için). */
export function devDisconnectAccount(): void {
  storage.remove(StorageKeys.devLinkedProvider);
}

// ---------------------------------------------------------------------------
// Profil › New look alerts
// ---------------------------------------------------------------------------

type AlertsState = { enabled: boolean; set: (on: boolean) => Promise<void> };

/**
 * Açık = sistem izni var VE kullanıcı kapatmamış. Açarken izin hiç sorulmadıysa sistem
 * penceresi açılır; reddedilmişse `onDenied` (Ayarlar paneli) çağrılır (KARARLAR §6).
 */
export function useNewLookAlerts(onDenied: () => void): AlertsState {
  const [pref, setPref] = useMMKVBoolean(StorageKeys.newLookAlerts, storage);
  const permission = useQuery({
    queryKey: ['notification-permission'],
    queryFn: () => Notifications.getPermissionsAsync(),
  });
  const { refetch } = permission;

  useEffect(() => {
    // Ayarlar'dan dönünce izin değişmiş olabilir.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refetch();
    });
    return () => sub.remove();
  }, [refetch]);

  const set = async (on: boolean) => {
    if (!on) {
      setPref(false);
      return;
    }
    setPref(true);
    const current = await Notifications.getPermissionsAsync();
    if (!current.granted && current.canAskAgain) await Notifications.requestPermissionsAsync();
    else if (!current.granted) onDenied();
    void refetch();
  };

  return { enabled: permission.data?.granted === true && pref !== false, set };
}
