import { useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';

import { queryKeys } from '@/data/keys';
import { getUserId } from '@/lib/session';
import { type CreditPack, purchasePack, purchasePlan } from '@/lib/store';
import type { PlanTier } from '@/lib/subscription';

export type PurchaseRequest = { kind: 'pack'; pack: CreditPack } | { kind: 'plan'; tier: PlanTier };

/** Bekleyen ya da biten isteği düğmeye eşlemek için (BuyCredits `pendingId` vb.). */
export const requestId = (request: PurchaseRequest) => (request.kind === 'pack' ? request.pack.id : request.tier);

/**
 * Ortak satın alma akışı: tek seferde bir istek, iptal sessiz, hata = 10f (çağıran gösterir,
 * `retry` aynı isteği tekrarlar). Başarıda bakiye ve geçmiş hemen tazelenir.
 */
export function usePurchase(onPurchased?: (request: PurchaseRequest) => void) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<PurchaseRequest | null>(null);
  const [failed, setFailed] = useState<PurchaseRequest | null>(null);

  const buy = async (request: PurchaseRequest) => {
    if (pending) return;
    setPending(request);
    setFailed(null);
    try {
      const outcome = request.kind === 'pack' ? await purchasePack(request.pack) : await purchasePlan(request.tier);
      if (outcome === 'cancelled') return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Realtime'ı beklemeden (bakiye önekine geçmiş de dahil).
      void queryClient.invalidateQueries({ queryKey: queryKeys.balance(getUserId()) });
      onPurchased?.(request);
    } catch (error) {
      console.warn('[store]', error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setFailed(request);
    } finally {
      setPending(null);
    }
  };

  return {
    pending,
    failed,
    buy: (request: PurchaseRequest) => void buy(request),
    retry: () => {
      if (failed) void buy(failed);
    },
    dismissFailure: () => setFailed(null),
  };
}
