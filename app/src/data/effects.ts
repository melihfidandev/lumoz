import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { supabase } from '@/lib/supabase';

import { queryKeys } from './keys';

const EFFECT_COLUMNS =
  'id, slug, name, tagline, description, series, tip, cost, est_seconds, cover_path, before_path, after_path, sort_order, is_featured, published_at';

/** NEW rozeti: son 7 günde yayınlanan efektler ("● 3 NEW THIS WEEK"). */
const NEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
/** NEW LOOKS (Keşfet satırı + Looks › New) en son yayınlanan bu kadar efekti gösterir. */
const NEWEST_LIMIT = 5;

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

/** Efekt başına son 7 gündeki başarılı üretim sayısı (TRENDING sırası, HOT, MOST POPULAR). */
function useEffectUses() {
  return useQuery({
    queryKey: queryKeys.effectUses(),
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('effect_weekly_uses');
      if (error) throw error;
      return new Map(data.map((row) => [row.effect_id, row.uses]));
    },
  });
}

export type Catalog = {
  all: Effect[];
  /** Haftalık kullanıma göre; eşitlikte yönetici sırası (sort_order). */
  trending: Effect[];
  /** Yayın tarihine göre en yeni önce, en fazla 5. */
  newest: Effect[];
  /** Keşfet'teki lime FEATURED LOOK kartı. */
  featured: Effect | null;
  /** Bu hafta en çok kullanılan; hiç kullanım yoksa trending'in ilki. */
  mostPopular: Effect | null;
  /** Son 7 günde yayınlananların sayısı. */
  newThisWeek: number;
  /** NEW rozeti: sadece en son yayınlanan efekt, o da son 7 gün içindeyse. */
  isNew: (effect: Effect) => boolean;
  /** HOT rozeti: bu haftanın en çok kullanılan efekti (en az 1 kullanım). */
  isHot: (effect: Effect) => boolean;
  bySlug: (slug: string) => Effect | undefined;
  byId: (id: string) => Effect | undefined;
};

/**
 * Efekt listesi + haftalık kullanım → Keşfet'in tüm bölümleri.
 * Kullanım sayısı yüklenemese bile katalog çalışır (sıra yönetici sırasına düşer).
 */
export function useCatalog() {
  const effects = useEffects();
  const uses = useEffectUses();
  const useCounts = uses.data;
  // "Yeni" hesabının referans zamanı: verinin çekildiği an (render sırasında Date.now() çağrılmaz).
  const fetchedAt = effects.dataUpdatedAt;

  const catalog = useMemo<Catalog | undefined>(() => {
    const all = effects.data;
    if (!all) return undefined;
    const usesOf = (e: Effect) => useCounts?.get(e.id) ?? 0;
    const trending = [...all].sort((a, b) => usesOf(b) - usesOf(a));
    const byDate = [...all].sort((a, b) => b.published_at.localeCompare(a.published_at));
    const newest = byDate.slice(0, NEWEST_LIMIT);
    const inWindow = (e: Effect) => fetchedAt - new Date(e.published_at).getTime() < NEW_WINDOW_MS;
    const latest = byDate.at(0);
    const newId = latest && inWindow(latest) ? latest.id : null;
    const isNew = (e: Effect) => e.id === newId;
    const top = trending.at(0);
    const hotId = top && usesOf(top) > 0 ? top.id : null;
    return {
      all,
      trending,
      newest,
      featured: all.find((e) => e.is_featured) ?? null,
      mostPopular: top ?? null,
      newThisWeek: all.filter(inWindow).length,
      isNew,
      isHot: (e) => e.id === hotId,
      bySlug: (slug) => all.find((e) => e.slug === slug),
      byId: (id) => all.find((e) => e.id === id),
    };
  }, [effects.data, useCounts, fetchedAt]);

  return {
    catalog,
    isLoading: effects.isLoading,
    isError: effects.isError,
    refetch: () => {
      void effects.refetch();
      void uses.refetch();
    },
  };
}

/** effect-media herkese açık; kapak ve önce/sonra görsellerinin adresi. */
export function effectMediaUrl(path: string | null): string | null {
  if (!path) return null;
  return supabase.storage.from('effect-media').getPublicUrl(path).data.publicUrl;
}
