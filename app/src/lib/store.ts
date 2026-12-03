import { useMMKVString } from 'react-native-mmkv';

import { runDevAction } from './devTools';
import { storage, StorageKeys } from './storage';
import { getSubscription, markIntroUsed, type PlanTier, setMockSubscription, weeklyCredits } from './subscription';

/**
 * Mağaza ürünleri. GEÇİCİ: RevenueCat bağlanınca fiyatlar mağazadan (yerelleştirilmiş) gelecek.
 * Kredi sayıları ve fiyatlar KARARLAR.md › Monetizasyon ile aynı.
 */
export const creditPacks = [
  { id: 'pack_30', credits: 30, price: '$2.99', popular: false },
  { id: 'pack_80', credits: 80, price: '$6.99', popular: true },
  { id: 'pack_200', credits: 200, price: '$14.99', popular: false },
] as const;

export type CreditPack = (typeof creditPacks)[number];

export type Plan = {
  tier: PlanTier;
  weeklyCredits: number;
  /** Haftalık fiyat. */
  price: string;
  /** İlk hafta fiyatı; teklif yoksa null (Gold Max). */
  introPrice: string | null;
};

export const plans: Record<PlanTier, Plan> = {
  gold: { tier: 'gold', weeklyCredits: weeklyCredits.gold, price: '$9.99', introPrice: '$5.99' },
  gold_max: { tier: 'gold_max', weeklyCredits: weeklyCredits.gold_max, price: '$19.99', introPrice: null },
};

/** Kullanıcı ödeme penceresini kapattıysa 'cancelled': panel gösterilmez (KARARLAR §5). */
export type PurchaseOutcome = 'purchased' | 'cancelled';

/** Gerçek mağaza hatası (kart reddi vb.): 10f gösterilir. */
export class PurchaseError extends Error {
  constructor() {
    super('purchase_failed');
    this.name = 'PurchaseError';
  }
}

/** Geliştirici menüsü: bir sonraki satın almanın sonucu (tek seferlik). */
export type MockPurchaseResult = 'cancel' | 'fail';

const MOCK_RESULTS: readonly (MockPurchaseResult | null)[] = [null, 'cancel', 'fail'];

const isMockResult = (value: string | undefined): value is MockPurchaseResult => value === 'cancel' || value === 'fail';

export function useNextPurchaseResult(): [MockPurchaseResult | null, () => void] {
  const [value, setValue] = useMMKVString(StorageKeys.devNextPurchase, storage);
  const current = isMockResult(value) ? value : null;
  const cycle = () => {
    const next = MOCK_RESULTS[(MOCK_RESULTS.indexOf(current) + 1) % MOCK_RESULTS.length];
    setValue(next ?? undefined);
  };
  return [current, cycle];
}

/** Ödeme penceresinin yerine: kısa bekleme + geliştirici menüsündeki sonuç. */
async function mockPaymentSheet(): Promise<PurchaseOutcome> {
  const value = storage.getString(StorageKeys.devNextPurchase);
  storage.remove(StorageKeys.devNextPurchase);
  await new Promise((resolve) => setTimeout(resolve, 800));
  if (value === 'fail') throw new PurchaseError();
  return value === 'cancel' ? 'cancelled' : 'purchased';
}

let completedPurchases = 0;

/**
 * Bu oturumda biten satın alma sayısı. Paywall'a gidip dönen ekran, sayının artıp artmadığına
 * bakarak işine (ör. 04c'den sonra üretim) kendiliğinden devam eder.
 */
export const purchaseCount = () => completedPurchases;

/**
 * GEÇİCİ taklit satın alma (sadece lumoz-dev'de çalışır). Gerçeği: RevenueCat → webhook → kredi.
 * Bakiye Realtime ile güncellenir.
 */
export async function purchasePack(pack: CreditPack): Promise<PurchaseOutcome> {
  const outcome = await mockPaymentSheet();
  if (outcome === 'purchased') {
    await runDevAction(pack.credits === 30 ? 'buy_pack_30' : pack.credits === 80 ? 'buy_pack_80' : 'buy_pack_200');
    completedPurchases += 1;
  }
  return outcome;
}

/** Gold / Gold Max abonelik ya da yükseltme (Gold → Gold Max anında, kredi 350'ye çıkar). */
export async function purchasePlan(tier: PlanTier): Promise<PurchaseOutcome> {
  const outcome = await mockPaymentSheet();
  if (outcome === 'purchased') {
    await runDevAction(tier === 'gold' ? 'set_gold' : 'set_gold_max');
    setMockSubscription(tier);
    markIntroUsed();
    completedPurchases += 1;
  }
  return outcome;
}

/**
 * Satın alımları geri yükle (10a / 10a-2). Bulunan abonelik varsa onun seviyesi döner.
 * GEÇİCİ: taklit mağazada "hesaptaki abonelik" = uygulamadaki taklit abonelik.
 */
export async function restorePurchases(): Promise<PlanTier | null> {
  await new Promise((resolve) => setTimeout(resolve, 800));
  const { tier } = getSubscription();
  return tier === 'free' ? null : tier;
}
