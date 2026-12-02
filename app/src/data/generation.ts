import { useQuery } from '@tanstack/react-query';

import type { Generation } from '@/lib/shoot/generate';
import { supabase } from '@/lib/supabase';

import { queryKeys } from './keys';

const ACTIVE: readonly Generation['status'][] = ['pending', 'processing'];
export const isActive = (g: Generation) => ACTIVE.includes(g.status);

/**
 * Tek çekim. Durum değişiklikleri Realtime ile gelir; Realtime kaçırırsa diye
 * çekim sürerken 3 sn'de bir yeniden sorulur.
 */
export function useGeneration(id: string) {
  return useQuery({
    queryKey: queryKeys.generation(id),
    queryFn: async () => {
      const { data, error } = await supabase.from('generations').select('*').eq('id', id).single();
      if (error) throw error;
      return data;
    },
    refetchInterval: (query) => (query.state.data && isActive(query.state.data) ? 3000 : false),
  });
}

/** Özel kovalardaki (originals, results) görseller için 1 saatlik imzalı adres. */
export function useSignedUrl(bucket: 'originals' | 'results', path: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.signedUrl(bucket, path ?? ''),
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path ?? '', 60 * 60);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}
