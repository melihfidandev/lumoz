import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';
import { useUserId } from '@/lib/session';

import { queryKeys } from './keys';

/** Kaydedilen efekt kimlikleri, en son kaydedilen önce. */
export function useSavedEffectIds() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.saved(userId),
    enabled: userId !== null,
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('saved_effects')
        .select('effect_id')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data.map((row) => row.effect_id);
    },
  });
}

/**
 * Kalbe basınca kaydet / kaldır. Arayüz hemen güncellenir; sunucu hata verirse geri alınır.
 */
export function useToggleSaved() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const key = queryKeys.saved(userId);

  return useMutation({
    mutationFn: async ({ effectId, save }: { effectId: string; save: boolean }) => {
      const { error } = save
        ? await supabase.from('saved_effects').upsert({ effect_id: effectId }, { ignoreDuplicates: true })
        : await supabase.from('saved_effects').delete().eq('effect_id', effectId);
      if (error) throw error;
    },
    onMutate: async ({ effectId, save }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<string[]>(key);
      const without = (previous ?? []).filter((id) => id !== effectId);
      queryClient.setQueryData<string[]>(key, save ? [effectId, ...without] : without);
      return { previous };
    },
    onError: (error, _vars, context) => {
      console.warn('[saved]', error);
      queryClient.setQueryData(key, context?.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}
