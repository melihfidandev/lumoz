import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { ListGroup, ListRow } from '@/components/ui/ListRow';
import { Text } from '@/components/ui/Text';
import { useDevAppGate } from '@/data/appConfig';
import { useCreditBalance } from '@/data/balance';
import { queryKeys } from '@/data/keys';
import { type DevAction, runDevAction, type SimulatedFailure, useNextShotFailure } from '@/lib/devTools';
import { devDisconnectAccount, useLinkedProvider } from '@/lib/account';
import { devHasPreviousAccount, devRestorePreviousAccount, devSwitchToNewGuest, useUserId } from '@/lib/session';
import { storage, StorageKeys } from '@/lib/storage';
import { useNextPurchaseResult } from '@/lib/store';
import { type PlanTier, setMockSubscription, useIntroEligible, useSubscription } from '@/lib/subscription';

const NEXT_SHOT_LABEL: Record<SimulatedFailure, string> = {
  content_filtered: 'REJECT',
  model_error: 'ERROR',
  slow: 'SLOW 40s',
};

/**
 * Profil › DEVELOPER. Sadece geliştirme sürümünde görünür (`__DEV__`).
 * Metinler bilerek çevrilmedi: kullanıcı bu bölümü hiç görmez.
 */
export function DevToolsSection() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const { data: balance } = useCreditBalance();
  const { tier } = useSubscription();
  const [introEligible, setIntroEligible] = useIntroEligible();
  const [nextPurchase, cycleNextPurchase] = useNextPurchaseResult();
  const [nextFailure, cycleNextFailure] = useNextShotFailure();
  const [busy, setBusy] = useState(false);
  const provider = useLinkedProvider();
  const [appGate, cycleAppGate] = useDevAppGate();
  const [hasPrevious, setHasPrevious] = useState(false);

  useEffect(() => {
    void devHasPreviousAccount().then(setHasPrevious);
  }, [userId]);

  const switchAccount = async (restore: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      if (restore) await devRestorePreviousAccount();
      else await devSwitchToNewGuest();
    } catch (error) {
      console.warn('[dev-tools] account', error);
    } finally {
      setHasPrevious(await devHasPreviousAccount());
      setBusy(false);
    }
  };

  const run = async (action: DevAction, nextTier?: PlanTier | null) => {
    if (busy) return;
    setBusy(true);
    try {
      await runDevAction(action);
      if (nextTier !== undefined) setMockSubscription(nextTier);
      await queryClient.invalidateQueries({ queryKey: queryKeys.balance(userId) });
    } catch (error) {
      console.warn('[dev-tools]', action, error);
    } finally {
      setBusy(false);
    }
  };

  const credits = balance ? `${balance.total} (sub ${balance.subCredits} · pack ${balance.packCredits})` : '…';

  return (
    <>
      <Text variant="label">Developer</Text>
      <ListGroup>
        <ListRow label="+100 credits" value={credits} onPress={() => void run('add_credits')} />
        <ListRow label="Reset credits to 0" onPress={() => void run('reset_credits')} />
        <ListRow
          label="Next shot"
          value={nextFailure ? NEXT_SHOT_LABEL[nextFailure] : 'OFF'}
          onPress={cycleNextFailure}
          last
        />
      </ListGroup>

      <Text variant="label">Developer · account</Text>
      <ListGroup>
        <ListRow
          label="New guest account"
          value={userId ? userId.slice(0, 8) : '…'}
          onPress={() => void switchAccount(false)}
          last={!hasPrevious && !provider}
        />
        {hasPrevious ? (
          <ListRow label="Back to previous account" onPress={() => void switchAccount(true)} last={!provider} />
        ) : null}
        {provider ? (
          <ListRow label="Disconnect (mock)" value={provider.toUpperCase()} onPress={devDisconnectAccount} last />
        ) : null}
      </ListGroup>

      <Text variant="label">Developer · subscription</Text>
      <ListGroup>
        <ListRow label="Free" selected={tier === 'free'} onPress={() => void run('end_gold', null)} />
        <ListRow label="Gold (150 / week)" selected={tier === 'gold'} onPress={() => void run('set_gold', 'gold')} />
        <ListRow
          label="Gold Max (350 / week)"
          selected={tier === 'gold_max'}
          onPress={() => void run('set_gold_max', 'gold_max')}
        />
        <ListRow
          label="First-week offer"
          value={introEligible ? 'AVAILABLE' : 'USED'}
          onPress={() => setIntroEligible(!introEligible)}
        />
        <ListRow
          label="Next purchase"
          value={nextPurchase === 'cancel' ? 'CANCEL' : nextPurchase === 'fail' ? 'FAIL' : 'OK'}
          onPress={cycleNextPurchase}
          last
        />
      </ListGroup>

      <Text variant="label">Developer · system</Text>
      <ListGroup>
        <ListRow
          label="Replay first launch"
          value="01 → 10d"
          onPress={() => {
            // Onboarding'i ve sessiz Gold kontrolünü baştan oynat (abonelik varsa 10d çıkar).
            storage.remove(StorageKeys.goldChecked);
            storage.remove(StorageKeys.onboardingDone);
          }}
        />
        <ListRow
          label="App gate (local)"
          value={appGate === 'update' ? 'UPDATE 11a' : appGate === 'maintenance' ? 'MAINTENANCE 11b' : 'OFF'}
          onPress={cycleAppGate}
          last
        />
      </ListGroup>
    </>
  );
}
