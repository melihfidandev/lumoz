import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useUserId } from '@/lib/session';
import { supabase } from '@/lib/supabase';

import { queryKeys } from './keys';

/**
 * İzin panelindeki metnin sürümü. Metin değişirse (ör. yeni bir yapay zekâ sağlayıcısı) burada
 * artırılır; bu sürümü onaylamamış herkes "Oluştur"da paneli yeniden görür.
 */
const AI_CONSENT_VERSION = 1;

/** Fotoğrafların yapay zekâya gönderilmesine izin verilmiş mi? (Apple 5.1.2(i)) */
export const aiConsentQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.aiConsent(userId),
    queryFn: async (): Promise<boolean> => {
      const { data, error } = await supabase.from('profiles').select('ai_consent_version').eq('id', userId).single();
      if (error) throw error;
      return (data.ai_consent_version ?? 0) >= AI_CONSENT_VERSION;
    },
  });

export function useAiConsent() {
  const userId = useUserId();
  return useQuery({ ...aiConsentQuery(userId ?? ''), enabled: userId !== null });
}

/** İzni verir (true) ya da geri alır (false). Sunucu kabul etmeden ekrandaki durum değişmez. */
export function useSetAiConsent() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (allow: boolean) => {
      const { error } = allow
        ? await supabase.rpc('give_ai_consent', { p_version: AI_CONSENT_VERSION })
        : await supabase.rpc('withdraw_ai_consent');
      if (error) throw error;
    },
    onSuccess: (_, allow) => {
      if (userId) queryClient.setQueryData(aiConsentQuery(userId).queryKey, allow);
    },
    onError: (error) => console.warn('[ai-consent]', error),
  });
}
