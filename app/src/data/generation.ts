import { type QueryClient, useQuery } from '@tanstack/react-query';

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

export type PrivateBucket = 'originals' | 'results';

const SIGNED_TTL_S = 60 * 60;
const SIGNED_FRESH_MS = 50 * 60 * 1000;

/** Özel kovalardaki (originals, results) görseller için 1 saatlik imzalı adres. */
export function useSignedUrl(bucket: PrivateBucket, path: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.signedUrl(bucket, path ?? ''),
    enabled: !!path,
    staleTime: SIGNED_FRESH_MS,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path ?? '', SIGNED_TTL_S);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}

/**
 * Galeri gibi çok görselli listeler için: önbellekte taze adresi olmayanları tek istekte
 * imzalar ve `useSignedUrl` önbelleğine yazar (detay ekranı aynı adresi yeniden kullanır).
 */
export async function primeSignedUrls(queryClient: QueryClient, bucket: PrivateBucket, paths: string[]) {
  const now = Date.now();
  const missing = paths.filter((path) => {
    const state = queryClient.getQueryState(queryKeys.signedUrl(bucket, path));
    return !state?.data || now - state.dataUpdatedAt > SIGNED_FRESH_MS;
  });
  if (missing.length === 0) return;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrls(missing, SIGNED_TTL_S);
  if (error) {
    console.warn('[signed-urls]', error);
    return;
  }
  for (const item of data) {
    if (item.path && item.signedUrl) queryClient.setQueryData(queryKeys.signedUrl(bucket, item.path), item.signedUrl);
  }
}

/**
 * expo-image kaynağı. İmzalı adres her yenilemede değişir; önbellek anahtarı dosya yolu
 * olduğu için aynı görsel tekrar indirilmez.
 */
export function privateImage(bucket: PrivateBucket, path: string | null | undefined, url: string | undefined) {
  return url && path ? { uri: url, cacheKey: `${bucket}/${path}` } : undefined;
}
