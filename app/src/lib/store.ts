import { runDevAction } from './devTools';
import { setMockSubscriptionTier } from './subscription';

/**
 * Mağaza ürünleri. GEÇİCİ: RevenueCat bağlanınca fiyatlar mağazadan (yerelleştirilmiş) gelecek.
 * Kredi sayıları ve fiyatlar KARARLAR.md › Fiyatlandırma ile aynı.
 */
export const creditPacks = [
  { id: 'pack_30', credits: 30, price: '$2.99', popular: false },
  { id: 'pack_80', credits: 80, price: '$6.99', popular: true },
  { id: 'pack_200', credits: 200, price: '$14.99', popular: false },
] as const;

export type CreditPack = (typeof creditPacks)[number];

export const goldOffer = { weeklyCredits: 150, introPrice: '$5.99', price: '$9.99' } as const;

/**
 * GEÇİCİ taklit satın alma (sadece lumoz-dev'de çalışır). Gerçeği: RevenueCat → webhook → kredi.
 * Dönen `true` = satın alındı; arayüz bakiye Realtime ile gelince devam eder.
 */
export async function purchasePack(pack: CreditPack): Promise<boolean> {
  const action = pack.credits === 30 ? 'buy_pack_30' : pack.credits === 80 ? 'buy_pack_80' : 'buy_pack_200';
  await runDevAction(action);
  return true;
}

export async function purchaseGold(): Promise<boolean> {
  await runDevAction('set_gold');
  setMockSubscriptionTier('gold');
  return true;
}
