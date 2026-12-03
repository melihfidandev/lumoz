import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { useMMKVString } from 'react-native-mmkv';

import { storage, StorageKeys } from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import { appVersion, compareVersions } from '@/lib/version';

import type { Json } from '@/lib/database.types';

export type AppGate = 'update' | 'maintenance';

export type AppConfig = {
  minVersion: string;
  /** Mağazadaki son sürüm (11a "NEW"); yoksa en düşük sürüm. */
  latestVersion: string;
  maintenance: boolean;
  maintenanceUntil: Date | null;
  /** Bakım metni ({en, tr}); yoksa standart metin. */
  maintenanceMessage: Json | null;
};

const isGate = (value: string | undefined): value is AppGate => value === 'update' || value === 'maintenance';

/** SADECE GELİŞTİRME: 11a / 11b'yi sunucuya dokunmadan göster (Profil › Developer). */
export function useDevAppGate(): [AppGate | null, () => void] {
  const [value, setValue] = useMMKVString(StorageKeys.devAppGate, storage);
  const current = isGate(value) ? value : null;
  const cycle = () => setValue(current === null ? 'update' : current === 'update' ? 'maintenance' : undefined);
  return [current, cycle];
}

/**
 * 11a / 11b kontrolü: `app_config` açılışta ve uygulama öne her geldiğinde okunur.
 * Okunamazsa (internet yok vb.) uygulama açık kalır; kapıyı sadece sunucunun cevabı kapatır.
 */
export function useAppGate() {
  const [devGate] = useDevAppGate();
  const query = useQuery({
    queryKey: ['app_config'],
    queryFn: async (): Promise<AppConfig> => {
      const { data, error } = await supabase
        .from('app_config')
        .select(
          'min_app_version_ios, min_app_version_android, latest_app_version_ios, latest_app_version_android, maintenance_mode, maintenance_until, maintenance_message',
        )
        .single();
      if (error) throw error;
      const ios = Platform.OS === 'ios';
      const minVersion = ios ? data.min_app_version_ios : data.min_app_version_android;
      return {
        minVersion,
        latestVersion: (ios ? data.latest_app_version_ios : data.latest_app_version_android) ?? minVersion,
        maintenance: data.maintenance_mode,
        maintenanceUntil: data.maintenance_until ? new Date(data.maintenance_until) : null,
        maintenanceMessage: data.maintenance_message,
      };
    },
    retry: 1,
    // Bakımdayken dakikada bir kendiliğinden tekrar bakılır.
    refetchInterval: (q) => (q.state.data?.maintenance ? 60_000 : false),
  });
  const { refetch } = query;

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refetch();
    });
    return () => sub.remove();
  }, [refetch]);

  const config = query.data;
  const serverGate: AppGate | null = !config
    ? null
    : compareVersions(appVersion, config.minVersion) < 0
      ? 'update'
      : config.maintenance
        ? 'maintenance'
        : null;

  return {
    gate: devGate ?? serverGate,
    config,
    /** İlk cevap geldi ya da hata verdi: splash kapanabilir. */
    settled: !query.isPending || devGate !== null,
    checking: query.isFetching,
    retry: () => void refetch(),
  };
}
