import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { supabase } from '@/lib/supabase';
import { useUserId } from '@/lib/session';

import { queryKeys } from './keys';

/**
 * Kullanıcıya ait canlı değişiklikleri tek kanaldan dinler ve önbelleği tazeler.
 * Kök layout'ta bir kez kullanılır (aynı kanala birden çok abonelik açılmasın).
 * Not: Postgres 17'de üretilmiş sütunlar (ör. `total`) Realtime'a gelmez; bu yüzden
 * gelen satırı önbelleğe yazmak yerine sorguyu yeniden çekiyoruz.
 */
export function useRealtimeSync(): void {
  const userId = useUserId();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (userId === null) return;

    const channel = supabase
      .channel(`user:${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'credit_balances', filter: `user_id=eq.${userId}` },
        () => void queryClient.invalidateQueries({ queryKey: queryKeys.balance(userId) }),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'generations', filter: `user_id=eq.${userId}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.myShots(userId) });
          void queryClient.invalidateQueries({ queryKey: queryKeys.generations() });
          void queryClient.invalidateQueries({ queryKey: queryKeys.effectUses() });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, queryClient]);
}
