import { useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { NoCreditsSheet } from '@/components/sheets/NoCreditsSheet';
import { OfflineSheet } from '@/components/sheets/OfflineSheet';
import { useCreditBalance } from '@/data/balance';
import { queryKeys } from '@/data/keys';
import type { Effect } from '@/data/effects';
import { getUserId } from '@/lib/session';
import { purchaseCount } from '@/lib/store';
import { type DraftPhoto, useShootDraft } from '@/lib/shoot/draft';
import { startGeneration } from '@/lib/shoot/generate';
import { uploadOriginal } from '@/lib/shoot/upload';

type Pending = { effect: Effect; photo: DraftPhoto };
type Sheet = 'none' | 'noCredits' | 'offline';

/**
 * Üretimi başlatan ortak akış (04b GENERATE, 06 tekrar dene, 05b TRY AGAIN):
 * kredi yetmiyorsa 04c → (satın alınca kendiliğinden devam) · yükleme · sunucu · 05'e geçiş.
 * İnternet yoksa 10e. Ekran, döndürülen `sheets`'i ağacına koymalı.
 */
export function useStartShot() {
  const { data: balance } = useCreditBalance();
  const queryClient = useQueryClient();
  const markUploaded = useShootDraft((s) => s.markUploaded);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sheet, setSheet] = useState<Sheet>('none');
  const [pending, setPending] = useState<Pending | null>(null);
  // 04c → paywall'a gidildiğinde o anki satın alma sayısı; dönüşte artmışsa çekim sürer.
  const paywallMark = useRef<number | null>(null);

  const run = async (effect: Effect, photo: DraftPhoto, skipBalanceCheck = false) => {
    if (busy) return;
    setPending({ effect, photo });
    setFailed(false);
    // Bakiye önbellekte yetmiyorsa sunucuya hiç gitmeden 04c (sunucu yine de kontrol eder).
    if (!skipBalanceCheck && balance && balance.total < effect.cost) {
      setSheet('noCredits');
      return;
    }
    const userId = getUserId();
    if (!userId) return;
    setBusy(true);
    try {
      let inputPath = photo.inputPath;
      if (!inputPath) {
        try {
          inputPath = await uploadOriginal(userId, photo);
        } catch (error) {
          console.warn('[upload]', error);
          setSheet('offline');
          return;
        }
        markUploaded(inputPath);
      }
      const result = await startGeneration(effect.id, inputPath);
      if (result.ok) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        // Realtime'ı beklemeden: galeri, sayaçlar ve bakiye hemen tazelensin.
        void queryClient.invalidateQueries({ queryKey: queryKeys.generations() });
        void queryClient.invalidateQueries({ queryKey: queryKeys.myShots(userId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.balance(userId) });
        router.replace({ pathname: '/shot/[id]', params: { id: result.generation.id } });
        return;
      }
      if (result.reason === 'insufficient_credits') setSheet('noCredits');
      else if (result.reason === 'offline') setSheet('offline');
      else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setFailed(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const close = () => setSheet('none');

  useFocusEffect(
    useCallback(() => {
      const mark = paywallMark.current;
      if (mark === null) return;
      paywallMark.current = null;
      if (purchaseCount() > mark && pending) void run(pending.effect, pending.photo, true);
      // `run` her çizimde yeniden oluşuyor; sadece odak dönüşünde çalışmalı.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pending]),
  );

  const sheets = (
    <>
      <NoCreditsSheet
        open={sheet === 'noCredits'}
        onClose={close}
        cost={pending?.effect.cost ?? 0}
        balance={balance?.total ?? 0}
        subCredits={balance?.subCredits ?? 0}
        onPurchased={() => {
          close();
          // Satın alma sunucuda bitti; önbellekteki bakiye henüz eski olabilir.
          if (pending) void run(pending.effect, pending.photo, true);
        }}
        onGoGold={() => {
          close();
          paywallMark.current = purchaseCount();
          router.push({ pathname: '/paywall', params: { resume: '1' } });
        }}
      />
      <OfflineSheet
        open={sheet === 'offline'}
        onClose={close}
        onRetry={() => {
          if (pending) void run(pending.effect, pending.photo);
        }}
      />
    </>
  );

  return { start: (effect: Effect, photo: DraftPhoto) => void run(effect, photo), busy, failed, sheets };
}
