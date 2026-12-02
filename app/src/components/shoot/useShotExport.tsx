import { useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import { NotifPromptSheet } from '@/components/sheets/NotifPromptSheet';
import { SaveDeniedSheet } from '@/components/sheets/SaveDeniedSheet';
import { useCatalog } from '@/data/effects';
import { localized } from '@/lib/localized';
import { recordNotifPromptShown, shouldShowNotifPrompt } from '@/lib/notifPrompt';
import { type Adjustments, adjustmentsSignature } from '@/lib/edit/adjustments';
import { editSourcesQuery, exportEdited } from '@/lib/edit/sources';
import { supabase } from '@/lib/supabase';

type Sheet = 'none' | 'saveDenied' | 'notif';

type ShotExportParams = {
  id: string;
  originalUrl: string | undefined;
  resultUrl: string | undefined;
  /** 0–100; SAVE/paylaş bu oranda birleştirir. */
  strength: number;
  /** 06e Edit ayarları; SAVE/paylaş bunları da işler. */
  adjustments: Adjustments;
};

/**
 * 06 Sonuç ve 07b Fotoğraf detayının ortak SAVE / paylaş mantığı:
 * Skia ile son hâli çiz (önizlemeyle aynı hat) → kaydet (izin yoksa 06c) →
 * ilk SAVE sonrası 06d bildirim ön ekranı.
 */
export function useShotExport({ id, originalUrl, resultUrl, strength, adjustments }: ShotExportParams) {
  const { i18n } = useTranslation();
  const queryClient = useQueryClient();
  const { catalog } = useCatalog();
  const [working, setWorking] = useState<'save' | 'share' | null>(null);
  const [sheet, setSheet] = useState<Sheet>('none');

  const ready = !!resultUrl && !!originalUrl;
  // Kaydedilen fotoğraf + oran + ayarlar; biri değişirse düğme tekrar SAVE olur.
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const currentKey = `${id}:${strength}:${adjustmentsSignature(adjustments)}`;
  const saved = savedKey === currentKey;

  const render = async () => {
    const sources = await queryClient.ensureQueryData(editSourcesQuery(id, originalUrl, resultUrl));
    return exportEdited(id, sources, { strength, adjustments });
  };

  const save = async () => {
    if (!ready || working) return;
    setWorking('save');
    try {
      const permission = await MediaLibrary.requestPermissionsAsync(true);
      if (!permission.granted) {
        if (Platform.OS === 'ios') setSheet('saveDenied');
        return;
      }
      await MediaLibrary.Asset.create(await render());
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSavedKey(currentKey);
      // İlk SAVE sonrası mutlu an: bildirim ön ekranı (kurallar notifPrompt.ts'de).
      if (await shouldShowNotifPrompt()) {
        recordNotifPromptShown();
        setTimeout(() => setSheet('notif'), 700);
      }
    } catch (error) {
      console.warn('[save]', error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setWorking(null);
    }
  };

  const share = async () => {
    if (!ready || working) return;
    setWorking('share');
    try {
      await Sharing.shareAsync(await render(), { mimeType: 'image/jpeg', UTI: 'public.jpeg' });
    } catch (error) {
      console.warn('[share]', error);
    } finally {
      setWorking(null);
    }
  };

  const sheets = (
    <>
      <SaveDeniedSheet open={sheet === 'saveDenied'} onClose={() => setSheet('none')} />
      <NotifPromptSheet
        open={sheet === 'notif'}
        onClose={() => setSheet('none')}
        newestLook={localized(catalog?.newest.at(0)?.name ?? null, i18n.language) || 'Lumoz'}
      />
    </>
  );

  return { ready, saved, working, save, share, sheets };
}

/** Efekt gücünü bırakınca kaydeder (non-destructive tarif). */
export function commitStrength(id: string, value: number): void {
  void supabase
    .from('generations')
    .update({ effect_strength: value })
    .eq('id', id)
    .then(({ error }) => error && console.warn('[strength]', error));
}
