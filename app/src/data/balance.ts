import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';
import { useUserId } from '@/lib/session';

import { queryKeys } from './keys';

export type CreditBalance = {
  /** Abonelik kredisi: yenilemede sıfırlanır, önce bu harcanır. */
  subCredits: number;
  /** Paket/kod kredisi: asla yanmaz. */
  packCredits: number;
  total: number;
};

/**
 * Kullanıcının kredi bakiyesi. Değişiklikler Realtime ile gelir (bkz. realtime.ts),
 * bu yüzden ayrıca yenilemeye gerek yok.
 */
export function useCreditBalance() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.balance(userId),
    enabled: userId !== null,
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('credit_balances')
        .select('sub_credits, pack_credits')
        .single();
      if (error) throw error;
      const balance: CreditBalance = {
        subCredits: data.sub_credits,
        packCredits: data.pack_credits,
        total: data.sub_credits + data.pack_credits,
      };
      return balance;
    },
  });
}
