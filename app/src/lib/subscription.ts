import { useMMKVBoolean, useMMKVString } from 'react-native-mmkv';

import { storage, StorageKeys } from './storage';

export type SubscriptionTier = 'free' | 'gold' | 'gold_max';
export type PlanTier = Exclude<SubscriptionTier, 'free'>;

/** Haftalık abonelik kredisi (KARARLAR §7). */
export const weeklyCredits: Record<PlanTier, number> = { gold: 150, gold_max: 350 };

export type Subscription = {
  tier: SubscriptionTier;
  /** Aboneliğin başladığı an (08c "SINCE" damgası). Ücretsizde null. */
  since: string | null;
  /** Bir sonraki yenileme (kredi dolumu). Ücretsizde null. */
  renewsAt: string | null;
};

const FREE: Subscription = { tier: 'free', since: null, renewsAt: null };
const WEEK = 7 * 24 * 60 * 60 * 1000;

const isPlanTier = (value: unknown): value is PlanTier => value === 'gold' || value === 'gold_max';

function parseSubscription(raw: string | undefined): Subscription {
  if (!raw) return FREE;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return FREE;
    if (!('tier' in value && 'since' in value && 'renewsAt' in value)) return FREE;
    const { tier, since, renewsAt } = value;
    if (!isPlanTier(tier) || typeof since !== 'string' || typeof renewsAt !== 'string') return FREE;
    return { tier, since, renewsAt };
  } catch {
    return FREE;
  }
}

/**
 * Kullanıcının aboneliği.
 * GEÇİCİ: RevenueCat bağlanana kadar taklit mağaza / Profil › Developer'ın yazdığı değer.
 */
export function useSubscription(): Subscription {
  const [raw] = useMMKVString(StorageKeys.devSubscription, storage);
  return parseSubscription(raw);
}

export function getSubscription(): Subscription {
  return parseSubscription(storage.getString(StorageKeys.devSubscription));
}

/**
 * GEÇİCİ taklit abonelik. Yükseltmede (Gold → Gold Max) dönem yeniden başlar,
 * "since" korunur; `null` = abonelik bitti.
 */
export function setMockSubscription(tier: PlanTier | null, now: number = Date.now()): void {
  if (tier === null) {
    storage.remove(StorageKeys.devSubscription);
    return;
  }
  const current = getSubscription();
  const value = {
    tier,
    since: current.since ?? new Date(now).toISOString(),
    renewsAt: new Date(now + WEEK).toISOString(),
  };
  storage.set(StorageKeys.devSubscription, JSON.stringify(value));
}

/**
 * Bir sonraki dolum anı. Taklit abonelik kendiliğinden yenilenmediği için geçmiş tarih
 * haftalık adımlarla ileri alınır (gerçekte RevenueCat yenileme tarihini verir).
 */
export function nextRefill(renewsAt: string, now: number = Date.now()): Date {
  let at = new Date(renewsAt).getTime();
  if (at <= now) at += Math.ceil((now - at + 1) / WEEK) * WEEK;
  return new Date(at);
}

/**
 * İlk hafta teklifine (introductory offer) uygunluk. Mağaza hesabı başına bir kez;
 * herhangi bir abonelik alınınca biter. GEÇİCİ: RevenueCat'in uygunluk kontrolü yerine.
 */
export function useIntroEligible(): [boolean, (eligible: boolean) => void] {
  const [used, setUsed] = useMMKVBoolean(StorageKeys.devIntroUsed, storage);
  return [used !== true, (eligible) => setUsed(!eligible)];
}

export function markIntroUsed(): void {
  storage.set(StorageKeys.devIntroUsed, true);
}
