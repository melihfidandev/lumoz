import { useQuery } from '@tanstack/react-query';

import type { Database, Json } from '@/lib/database.types';
import { useUserId } from '@/lib/session';
import { supabase } from '@/lib/supabase';

import { queryKeys } from './keys';

export type CreditReason = Database['public']['Enums']['credit_reason'];

export type CreditEntry = {
  id: number;
  reason: CreditReason;
  amount: number;
  createdAt: string;
  /** Çekim satırlarında efektin çok dilli adı (efekt yayından kalktıysa null). */
  effectName: Json | null;
  /** Abonelik dolumunda hangi plan (`metadata.tier`). */
  planTier: 'gold' | 'gold_max' | null;
};

/** 08 HISTORY: son 30 gün. */
export const HISTORY_DAYS = 30;
const HISTORY_LIMIT = 100;

function planTierOf(metadata: Json): CreditEntry['planTier'] {
  if (typeof metadata !== 'object' || metadata === null || Array.isArray(metadata)) return null;
  const tier = metadata.tier;
  return tier === 'gold' || tier === 'gold_max' ? tier : null;
}

/** Kullanıcının kredi defteri (en yeni üstte). Bakiye değişince Realtime önekiyle tazelenir. */
export function useCreditHistory() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.creditHistory(userId),
    enabled: userId !== null,
    queryFn: async () => {
      const since = new Date(Date.now() - HISTORY_DAYS * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from('credit_ledger')
        .select('id, reason, amount, metadata, created_at, effect:effects(name)')
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(HISTORY_LIMIT);
      if (error) throw error;
      return data.map((row): CreditEntry => ({
        id: row.id,
        reason: row.reason,
        amount: row.amount ?? 0,
        createdAt: row.created_at,
        effectName: row.effect?.name ?? null,
        planTier: planTierOf(row.metadata),
      }));
    },
  });
}
