import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';
import { useUserId } from '@/lib/session';

import { queryKeys } from './keys';

export type MyShotStats = {
  /** New shot panelindeki LAST USED kartı. */
  lastUsed: { effectId: string; at: string } | null;
  /** Efekt başına çekim sayısı (Saved › MOST USED · 7 SHOTS). */
  shotsByEffect: Map<string, number>;
};

/** Kullanıcının kendi çekimlerinden özet. Başarısız çekimler sayılmaz (kredisi iade edildi). */
export function useMyShotStats() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.myShots(userId),
    enabled: userId !== null,
    staleTime: Infinity,
    queryFn: async (): Promise<MyShotStats> => {
      const { data, error } = await supabase
        .from('generations')
        .select('effect_id, created_at')
        .neq('status', 'failed')
        .order('created_at', { ascending: false });
      if (error) throw error;
      const shotsByEffect = new Map<string, number>();
      for (const row of data) shotsByEffect.set(row.effect_id, (shotsByEffect.get(row.effect_id) ?? 0) + 1);
      const first = data.at(0);
      return {
        lastUsed: first ? { effectId: first.effect_id, at: first.created_at } : null,
        shotsByEffect,
      };
    },
  });
}
