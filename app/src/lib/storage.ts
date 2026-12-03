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
  /** Profil › New look alerts (izin verilmişse bile kullanıcı kapatabilir). */
  newLookAlerts: 'notif.newLooks',
  /** 01/01b bitti ya da atlandı. */
  onboardingDone: 'onboarding.done',
  /** İlk açılıştaki sessiz Gold kontrolü yapıldı (10d bir kez). */
  goldChecked: 'firstLaunch.goldChecked',
  // Sadece geliştirme sürümü (Profil › Developer)
  /** 11a / 11b'yi sunucuya dokunmadan göstermek için. */
  devAppGate: 'dev.appGate',
  devNextShotFails: 'dev.nextShotFails',
  // GEÇİCİ taklit mağaza (RevenueCat gelene kadar)
  devSubscription: 'dev.subscription',
  devIntroUsed: 'dev.introUsed',
  devNextPurchase: 'dev.nextPurchase',
  // GEÇİCİ taklit Apple/Google bağlama (gerçek entegrasyon fazına kadar)
  devLinkedProvider: 'dev.linkedProvider',
} as const;
