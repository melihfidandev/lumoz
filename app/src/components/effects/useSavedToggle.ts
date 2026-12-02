import { useCallback, useMemo } from 'react';

import type { Effect } from '@/data/effects';
import { useSavedEffectIds, useToggleSaved } from '@/data/saved';

/** Kalp durumu + değiştirme; kartların ortak ihtiyacı. */
export function useSavedToggle() {
  const { data: savedIds } = useSavedEffectIds();
  const { mutate } = useToggleSaved();
  const savedSet = useMemo(() => new Set(savedIds ?? []), [savedIds]);
  const toggle = useCallback(
    (effect: Effect, save: boolean) => mutate({ effectId: effect.id, save }),
    [mutate],
  );
  return { savedIds: savedIds ?? [], isSaved: (e: Effect) => savedSet.has(e.id), toggle };
}
