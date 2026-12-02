import * as Notifications from 'expo-notifications';

import { storage, StorageKeys } from './storage';

const WEEK = 7 * 24 * 60 * 60 * 1000;
const MAX_ASKS = 3;

/**
 * 06d ön ekranı gösterilsin mi? (KARARLAR §6 › Bildirim)
 * İzin hiç sorulmadıysa, en fazla 3 kez ve "Not now"dan en az 7 gün sonra.
 */
export async function shouldShowNotifPrompt(now: number = Date.now()): Promise<boolean> {
  const count = storage.getNumber(StorageKeys.notifPromptCount) ?? 0;
  const lastAt = storage.getNumber(StorageKeys.notifPromptLastAt) ?? 0;
  if (count >= MAX_ASKS || now - lastAt < WEEK) return false;
  const { status } = await Notifications.getPermissionsAsync();
  return status === Notifications.PermissionStatus.UNDETERMINED;
}

export function recordNotifPromptShown(now: number = Date.now()): void {
  storage.set(StorageKeys.notifPromptCount, (storage.getNumber(StorageKeys.notifPromptCount) ?? 0) + 1);
  storage.set(StorageKeys.notifPromptLastAt, now);
}

/** İşletim sistemi penceresi. Push token kaydı gerçek entegrasyon fazında. */
export async function requestNotifications(): Promise<boolean> {
  const { granted } = await Notifications.requestPermissionsAsync();
  return granted;
}
