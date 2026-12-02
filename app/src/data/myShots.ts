import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';
import { useUserId } from '@/lib/session';

import { queryKeys } from './keys';

export type MyShotStats = {
  /** New shot panelindeki LAST USED kartı. */
  lastUsed: { effectId: string; at: string } | null;
  /** Efekt başına çekim sayısı (Saved › MOST USED · 7 SHOTS). */
  shotsByEffect: Map<string, number>;
  /**
   * 07 Galeri kutuları: SHOTS (biten), LOOKS (farklı efekt), USED (çekimlere harcanan kredi;
   * kredi defterinden, iadeler düşülmüş — fotoğraf silinse de değişmez).
   */
  shots: number;
  looks: number;
  used: number;
};

/** Kullanıcının kendi çekimlerinden özet. Başarısız çekimler sayılmaz (kredisi iade edildi). */
export function useMyShotStats() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.myShots(userId),
    enabled: userId !== null,
    staleTime: Infinity,
    queryFn: async (): Promise<MyShotStats> => {
      const [shotsResult, ledgerResult] = await Promise.all([
        supabase.from('generations').select('effect_id, created_at, status').order('created_at', { ascending: false }),
        supabase.from('credit_ledger').select('amount').in('reason', ['generation_charge', 'generation_refund']),
      ]);
      if (shotsResult.error) throw shotsResult.error;
      if (ledgerResult.error) throw ledgerResult.error;
      const data = shotsResult.data;
      const live = data.filter((row) => row.status !== 'failed');
      const shotsByEffect = new Map<string, number>();
      for (const row of live) shotsByEffect.set(row.effect_id, (shotsByEffect.get(row.effect_id) ?? 0) + 1);
      const done = data.filter((row) => row.status === 'succeeded');
      const first = live.at(0);
      return {
        lastUsed: first ? { effectId: first.effect_id, at: first.created_at } : null,
        shotsByEffect,
        shots: done.length,
        looks: new Set(done.map((row) => row.effect_id)).size,
        used: -ledgerResult.data.reduce((sum, row) => sum + (row.amount ?? 0), 0),
      };
    },
  });
}
