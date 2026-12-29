import { useMMKVString } from 'react-native-mmkv';

import { storage, StorageKeys } from './storage';
import { supabase } from './supabase';

/**
 * SADECE GELİŞTİRME. Sunucudaki `dev-tools` fonksiyonu yalnızca lumoz-dev'de ve sadece
 * `app/.env.local`'daki anahtarı gönderen uygulamaya açık; diğer her istek 404 döner.
 */
export type DevAction =
  | 'add_credits'
  | 'reset_credits'
  | 'set_gold'
  | 'set_gold_max'
  | 'end_gold'
  | 'buy_pack_30'
  | 'buy_pack_80'
  | 'buy_pack_200';

export async function runDevAction(action: DevAction): Promise<void> {
  const { error } = await supabase.functions.invoke('dev-tools', {
    body: { action },
    headers: { 'x-dev-tools-key': process.env.EXPO_PUBLIC_DEV_TOOLS_KEY ?? '' },
  });
  if (error) throw error;
}

/**
 * Bir sonraki çekimin sahte davranışı: reddedildi (05c), teknik hata (05b) ya da
 * yavaş (40 sn; işleniyor ekranı/galeri kartını denemek için). Tek seferlik.
 */
export type SimulatedFailure = 'content_filtered' | 'model_error' | 'slow';

const FAILURE_CYCLE: readonly (SimulatedFailure | null)[] = [null, 'content_filtered', 'model_error', 'slow'];

const isFailure = (value: string | undefined): value is SimulatedFailure =>
  value === 'content_filtered' || value === 'model_error' || value === 'slow';

export function nextShotFailure(): SimulatedFailure | null {
  const value = storage.getString(StorageKeys.devNextShotFails);
  return isFailure(value) ? value : null;
}

export function clearNextShotFailure(): void {
  storage.remove(StorageKeys.devNextShotFails);
}

/** Geliştirici menüsü: OFF → REJECT → ERROR → SLOW → OFF. */
export function useNextShotFailure(): [SimulatedFailure | null, () => void] {
  const [value, setValue] = useMMKVString(StorageKeys.devNextShotFails, storage);
  const current = isFailure(value) ? value : null;
  const cycle = () => {
    const next = FAILURE_CYCLE[(FAILURE_CYCLE.indexOf(current) + 1) % FAILURE_CYCLE.length];
    setValue(next ?? undefined);
  };
  return [current, cycle];
}
