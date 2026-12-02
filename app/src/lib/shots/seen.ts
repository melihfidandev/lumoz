import { useMemo } from 'react';
import { useMMKVString } from 'react-native-mmkv';

import { storage, StorageKeys } from '../storage';

/** Son açılan çekimler; galeride NEW rozeti "bitti ama henüz bakılmadı" demek. */
const MAX_SEEN = 300;

function readSeen(value: string | undefined): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function markShotSeen(id: string): void {
  const seen = readSeen(storage.getString(StorageKeys.seenShots));
  if (seen.includes(id)) return;
  storage.set(StorageKeys.seenShots, JSON.stringify([id, ...seen].slice(0, MAX_SEEN)));
}

export function useSeenShots(): Set<string> {
  const [value] = useMMKVString(StorageKeys.seenShots, storage);
  return useMemo(() => new Set(readSeen(value)), [value]);
}
