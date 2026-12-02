import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import type { Generation } from '@/lib/shoot/generate';
import { supabase } from '@/lib/supabase';
import { useUserId } from '@/lib/session';

import { primeSignedUrls } from './generation';
import { queryKeys } from './keys';

const SHOT_COLUMNS =
  'id, effect_id, status, input_path, output_path, cost, refunded_at, error_code, effect_strength, adjustments, created_at, completed_at';
const PAGE_SIZE = 60;

export type Shot = Pick<
  Generation,
  | 'id'
  | 'effect_id'
  | 'status'
  | 'input_path'
  | 'output_path'
  | 'cost'
  | 'refunded_at'
  | 'error_code'
  | 'effect_strength'
  | 'adjustments'
  | 'created_at'
  | 'completed_at'
>;

/**
 * 07 Galeri: en yeni önce, 60'lık sayfalar. Durum değişiklikleri Realtime ile gelir
 * (realtime.ts 'generation' önekini geçersiz kılar). Sonuç görsellerinin adresleri sayfa
 * gelirken toplu imzalanır.
 */
export function useGallery() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: queryKeys.gallery(userId),
    enabled: userId !== null,
    staleTime: Infinity,
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }): Promise<Shot[]> => {
      let request = supabase.from('generations').select(SHOT_COLUMNS).order('created_at', { ascending: false });
      if (pageParam) request = request.lt('created_at', pageParam);
      const { data, error } = await request.limit(PAGE_SIZE);
      if (error) throw error;
      const outputs = data.flatMap((shot) => (shot.output_path ? [shot.output_path] : []));
      await primeSignedUrls(queryClient, 'results', outputs);
      return data;
    },
    getNextPageParam: (last) => (last.length === PAGE_SIZE ? last[last.length - 1]?.created_at : undefined),
    // Realtime kaçırırsa (arka plan, kopan soket) işlenen çekim varken 3 sn'de bir sor.
    refetchInterval: (q) =>
      q.state.data?.pages.some((page) => page.some((s) => s.status === 'pending' || s.status === 'processing'))
        ? 3000
        : false,
  });
  const shots = query.data?.pages.flat();
  return { ...query, shots };
}

/**
 * Çekimi siler: satır + sonuç dosyası; orijinal başka çekimde ("aynı foto, başka görünüm")
 * kullanılmıyorsa o da silinir. Kredi defteri kaydı kalır (generation_id boşalır).
 */
export async function deleteShot(shot: Pick<Shot, 'id' | 'input_path' | 'output_path'>): Promise<void> {
  const { error } = await supabase.from('generations').delete().eq('id', shot.id);
  if (error) throw error;
  if (shot.output_path) {
    const { error: removeError } = await supabase.storage.from('results').remove([shot.output_path]);
    if (removeError) console.warn('[delete-shot] result', removeError);
  }
  const { count } = await supabase
    .from('generations')
    .select('id', { count: 'exact', head: true })
    .eq('input_path', shot.input_path);
  if (count === 0) {
    const { error: removeError } = await supabase.storage.from('originals').remove([shot.input_path]);
    if (removeError) console.warn('[delete-shot] original', removeError);
  }
}

export function useDeleteShot() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteShot,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.generations() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myShots(userId) }),
      ]);
    },
  });
}

/** 07d · Bildirim sebepleri (sunucuda serbest metin, en fazla 40 karakter). */
export const REPORT_REASONS = ['offensive', 'harmful', 'someones_photo', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export async function reportShot(id: string, reason: ReportReason): Promise<void> {
  const { error } = await supabase.rpc('report_generation', { p_generation_id: id, p_reason: reason });
  if (error) throw error;
}
