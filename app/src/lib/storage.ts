import { createMMKV } from 'react-native-mmkv';

/**
 * Küçük, hassas olmayan kalıcı ayarlar (dil seçimi, bildirim sorulma sayısı vb.).
 * Oturum/token gibi gizli şeyler buraya DEĞİL, expo-secure-store'a gider.
 */
export const storage = createMMKV({ id: 'lumoz' });

export const StorageKeys = {
  language: 'settings.language',
  notifPromptCount: 'notif.promptCount',
  notifPromptLastAt: 'notif.promptLastAt',
  seenShots: 'shots.seen',
  // Sadece geliştirme sürümü (Profil › Developer)
  devNextShotFails: 'dev.nextShotFails',
  // GEÇİCİ taklit mağaza (RevenueCat gelene kadar)
  devSubscription: 'dev.subscription',
  devIntroUsed: 'dev.introUsed',
  devNextPurchase: 'dev.nextPurchase',
} as const;
