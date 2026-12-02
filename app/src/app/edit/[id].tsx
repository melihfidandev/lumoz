import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Editor } from '@/components/edit/Editor';
import { LoadError } from '@/components/effects/LoadError';
import { ShotImage } from '@/components/shoot/ShotImage';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { useGeneration, useSignedUrl } from '@/data/generation';
import { saveAdjustments } from '@/data/shotEdits';
import { parseAdjustments, sameAdjustments } from '@/lib/edit/adjustments';
import { editSourcesQuery } from '@/lib/edit/sources';
import type { Generation } from '@/lib/shoot/generate';
import { dateStamp } from '@/lib/shots/format';
import { colors, space } from '@/theme';

/**
 * 06e · AI çekimini düzenleme: 8 ayar, kredi harcamaz. DONE ayarları kaydeder (sadece
 * değişenler), X vazgeçer. Sonuç ekranındaki EFFECT oranı `strength` parametresiyle gelir
 * (henüz sunucuya yazılmamış olabilir).
 */
export default function EditScreen() {
  const { id, strength } = useLocalSearchParams<{ id: string; strength?: string }>();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const generation = useGeneration(id);

  if (generation.data?.status === 'succeeded') {
    const parsed = Number(strength);
    const effectStrength =
      strength !== undefined && Number.isFinite(parsed) && parsed >= 0 && parsed <= 100
        ? Math.round(parsed)
        : generation.data.effect_strength;
    return <ShotEditor generation={generation.data} strength={effectStrength} />;
  }

  // Çekim yükleniyor / bulunamadı / bitmemiş: sadece kapatma düğmesi ve durum.
  const failed = generation.isError || generation.data !== undefined;
  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, space.xl) }]}>
      <View style={styles.header}>
        <IconButton icon="close" onPress={() => router.back()} accessibilityLabel={t('common.cancel')} />
      </View>
      {failed ? (
        <LoadError
          onRetry={() => void generation.refetch()}
          title={t('edit.loadError')}
          text={t('explore.errorText')}
        />
      ) : (
        <View style={styles.loadingFrame}>
          <Skeleton height={430} radius={20} />
        </View>
      )}
    </View>
  );
}

function ShotEditor({ generation, strength }: { generation: Generation; strength: number }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Ekran açıldığındaki tarif; DONE'da fark yoksa sunucuya yazılmaz.
  const [initial] = useState(() => parseAdjustments(generation.adjustments));
  const [adjustments, setAdjustments] = useState(initial);

  const originalUrl = useSignedUrl('originals', generation.input_path);
  const resultUrl = useSignedUrl('results', generation.output_path);
  const sources = useQuery(editSourcesQuery(generation.id, originalUrl.data, resultUrl.data));

  const done = () => {
    if (!sameAdjustments(initial, adjustments)) saveAdjustments(queryClient, generation.id, adjustments);
    router.back();
  };

  return (
    <Editor
      adjustments={adjustments}
      onChange={setAdjustments}
      renderPhoto={(shown) => (
        <ShotImage
          id={generation.id}
          inputPath={generation.input_path}
          outputPath={generation.output_path}
          originalUrl={originalUrl.data}
          resultUrl={resultUrl.data}
          strength={strength}
          adjustments={shown}
          live
        />
      )}
      stamp={dateStamp(generation.created_at)}
      loading={sources.isLoading}
      failed={sources.isError || originalUrl.isError || resultUrl.isError}
      onRetry={() => {
        if (originalUrl.isError) void originalUrl.refetch();
        if (resultUrl.isError) void resultUrl.refetch();
        if (sources.isError) void sources.refetch();
      }}
      onClose={() => router.back()}
      action={<Button label={t('edit.done')} height={44} onPress={done} style={styles.headerButton} />}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black, paddingHorizontal: space.xl, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  loadingFrame: { flex: 1, maxHeight: 430 },
  headerButton: { paddingHorizontal: 16, borderRadius: 12 },
});
