import type { InfiniteData, QueryClient } from '@tanstack/react-query';

import type { Adjustments } from '@/lib/edit/adjustments';
import type { Generation } from '@/lib/shoot/generate';
import { supabase } from '@/lib/supabase';

import type { Shot } from './gallery';
import { queryKeys } from './keys';

/**
 * 06e DONE: ayarları kaydeder. Önbellek hemen güncellenir (Sonuç ve Detay ekranı düzenlenmiş
 * hâli beklemeden gösterir); sunucu yazımı arkada yapılır, başarısız olursa sunucudaki hâle dönülür.
 */
export function saveAdjustments(queryClient: QueryClient, id: string, adjustments: Adjustments): void {
  queryClient.setQueryData<Generation>(queryKeys.generation(id), (old) => (old ? { ...old, adjustments } : old));
  queryClient.setQueriesData<InfiniteData<Shot[]>>({ queryKey: [...queryKeys.generations(), 'list'] }, (data) =>
    data
      ? { ...data, pages: data.pages.map((page) => page.map((s) => (s.id === id ? { ...s, adjustments } : s))) }
      : data,
  );
  void supabase
    .from('generations')
    .update({ adjustments })
    .eq('id', id)
    .then(({ error }) => {
      if (!error) return;
      console.warn('[adjustments]', error);
      void queryClient.invalidateQueries({ queryKey: queryKeys.generations() });
    });
}
