import { useMMKVString } from 'react-native-mmkv';

import { storage, StorageKeys } from './storage';

export type SubscriptionTier = 'free' | 'gold' | 'gold_max';

const TIERS: readonly SubscriptionTier[] = ['free', 'gold', 'gold_max'];

const isTier = (value: string | undefined): value is SubscriptionTier =>
  TIERS.some((tier) => tier === value);

/**
 * Kullanıcının abonelik seviyesi.
 * GEÇİCİ: RevenueCat bağlanana kadar Profil › Developer menüsünden ayarlanan taklit değer.
 */
export function useSubscriptionTier(): SubscriptionTier {
  const [value] = useMMKVString(StorageKeys.devSubscriptionTier, storage);
  return isTier(value) ? value : 'free';
}

/** GEÇİCİ: sadece geliştirici menüsü kullanır. */
export function setMockSubscriptionTier(tier: SubscriptionTier): void {
  storage.set(StorageKeys.devSubscriptionTier, tier);
}
