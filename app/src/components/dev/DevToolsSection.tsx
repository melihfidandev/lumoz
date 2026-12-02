import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { ListGroup, ListRow } from '@/components/ui/ListRow';
import { Text } from '@/components/ui/Text';
import { useCreditBalance } from '@/data/balance';
import { queryKeys } from '@/data/keys';
import { type DevAction, runDevAction, useNextShotFailure } from '@/lib/devTools';
import { useUserId } from '@/lib/session';
import { setMockSubscriptionTier, type SubscriptionTier, useSubscriptionTier } from '@/lib/subscription';

/**
 * Profil › DEVELOPER. Sadece geliştirme sürümünde görünür (`__DEV__`).
 * Metinler bilerek çevrilmedi: kullanıcı bu bölümü hiç görmez.
 */
export function DevToolsSection() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const { data: balance } = useCreditBalance();
  const tier = useSubscriptionTier();
  const [nextFailure, cycleNextFailure] = useNextShotFailure();
  const [busy, setBusy] = useState(false);

  const run = async (action: DevAction, nextTier?: SubscriptionTier) => {
    if (busy) return;
    setBusy(true);
    try {
      await runDevAction(action);
      if (nextTier) setMockSubscriptionTier(nextTier);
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
          label="Next shot fails"
          value={nextFailure === 'content_filtered' ? 'REJECT' : nextFailure === 'model_error' ? 'ERROR' : 'OFF'}
          onPress={cycleNextFailure}
          last
        />
      </ListGroup>

      <Text variant="label">Developer · subscription</Text>
      <ListGroup>
        <ListRow label="Free" selected={tier === 'free'} onPress={() => void run('end_gold', 'free')} />
        <ListRow label="Gold (150 / week)" selected={tier === 'gold'} onPress={() => void run('set_gold', 'gold')} />
        <ListRow
          label="Gold Max (350 / week)"
          selected={tier === 'gold_max'}
          onPress={() => void run('set_gold_max', 'gold_max')}
          last
        />
      </ListGroup>
    </>
  );
}
