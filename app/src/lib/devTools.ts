import { useMMKVBoolean } from 'react-native-mmkv';

import { storage, StorageKeys } from './storage';
import { supabase } from './supabase';

/**
 * SADECE GELİŞTİRME. Sunucudaki `dev-tools` fonksiyonu yalnızca lumoz-dev'de açık;
 * canlı projede her istek 404 döner.
 */
export type DevAction = 'add_credits' | 'reset_credits' | 'set_gold' | 'set_gold_max' | 'end_gold';

export async function runDevAction(action: DevAction): Promise<void> {
  const { error } = await supabase.functions.invoke('dev-tools', { body: { action } });
  if (error) throw error;
}

/** Açıkken bir sonraki çekim "içerik reddedildi" ile başarısız olur (iade akışını denemek için). */
export function useNextShotFails() {
  return useMMKVBoolean(StorageKeys.devNextShotFails, storage);
}
