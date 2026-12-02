import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';

import { queryKeys } from './keys';

const EFFECT_COLUMNS =
  'id, slug, name, tagline, description, series, cost, est_seconds, cover_path, before_path, after_path, sort_order, is_featured, published_at';

async function fetchEffects() {
  const { data, error } = await supabase
    .from('effects')
    .select(EFFECT_COLUMNS)
    .order('sort_order')
    .order('published_at', { ascending: false });
  if (error) throw error;
  return data;
}

export type Effect = Awaited<ReturnType<typeof fetchEffects>>[number];

/** Yayındaki tüm efektler (RLS sadece aktif ve yayın tarihi gelmiş olanları döndürür). */
export function useEffects() {
  return useQuery({
    queryKey: queryKeys.effects(),
    queryFn: fetchEffects,
    staleTime: 5 * 60 * 1000,
  });
}

/** effect-media herkese açık; kapak ve önce/sonra görsellerinin adresi. */
export function effectMediaUrl(path: string | null): string | null {
  if (!path) return null;
  return supabase.storage.from('effect-media').getPublicUrl(path).data.publicUrl;
}
