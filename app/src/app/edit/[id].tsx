import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadError } from '@/components/effects/LoadError';
import { EditRuler } from '@/components/edit/EditRuler';
import { EditToolbar } from '@/components/edit/EditToolbar';
import { ShotImage } from '@/components/shoot/ShotImage';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { useGeneration, useSignedUrl } from '@/data/generation';
import { saveAdjustments } from '@/data/shotEdits';
import { upper } from '@/i18n';
import {
  ADJUSTMENT_KEYS,
  type AdjustmentKey,
  type Adjustments,
  countChanges,
  formatAdjustment,
  isBipolar,
  parseAdjustments,
  sameAdjustments,
  withAdjustment,
} from '@/lib/edit/adjustments';
import { editSourcesQuery } from '@/lib/edit/sources';
import type { Generation } from '@/lib/shoot/generate';
import { dateStamp } from '@/lib/shots/format';
import { colors, fonts, space } from '@/theme';

const NO_ADJUSTMENTS: Adjustments = {};

/**
 * 06e · Edit: 8 ayar, kredi harcamaz. Önizleme SAVE ile aynı Skia hattıyla çizilir.
 * DONE ayarları kaydeder (sadece değişenler), X vazgeçer. Sonuç ekranındaki EFFECT oranı
 * `strength` parametresiyle gelir (henüz sunucuya yazılmamış olabilir).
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
    return <EditView generation={generation.data} strength={effectStrength} />;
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

function EditView({ generation, strength }: { generation: Generation; strength: number }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  // Ekran açıldığındaki tarif; DONE'da fark yoksa sunucuya yazılmaz.
  const [initial] = useState(() => parseAdjustments(generation.adjustments));
  const [adjustments, setAdjustments] = useState(initial);
  const [selected, setSelected] = useState<AdjustmentKey>(
    () => ADJUSTMENT_KEYS.find((key) => initial[key]) ?? 'exposure',
  );
  const [comparing, setComparing] = useState(false);

  const originalUrl = useSignedUrl('originals', generation.input_path);
  const resultUrl = useSignedUrl('results', generation.output_path);
  const sources = useQuery(editSourcesQuery(generation.id, originalUrl.data, resultUrl.data));
  const loadFailed = sources.isError || originalUrl.isError || resultUrl.isError;

  const value = adjustments[selected] ?? 0;
  const name = t(`edit.${selected}`);

  const retry = () => {
    if (originalUrl.isError) void originalUrl.refetch();
    if (resultUrl.isError) void resultUrl.refetch();
    if (sources.isError) void sources.refetch();
  };

  const done = () => {
    if (!sameAdjustments(initial, adjustments)) saveAdjustments(queryClient, generation.id, adjustments);
    router.back();
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, space.xl) }]}>
      <View style={styles.header}>
        <IconButton icon="close" onPress={() => router.back()} accessibilityLabel={t('common.cancel')} />
        <View style={styles.titleBox} accessible accessibilityRole="header">
          <Text style={styles.changes}>{upper(t('edit.changes', { count: countChanges(adjustments) }))}</Text>
          <Text style={styles.title}>{upper(t('edit.title'))}</Text>
        </View>
        <Button label={t('edit.done')} height={44} onPress={done} style={styles.done} />
      </View>

      <Pressable
        style={styles.photo}
        onPressIn={() => {
          if (loadFailed) return;
          Haptics.selectionAsync();
          setComparing(true);
        }}
        onPressOut={() => setComparing(false)}
        accessibilityRole="image"
        accessibilityLabel={t('edit.holdLabel')}
      >
        <ShotImage
          id={generation.id}
          inputPath={generation.input_path}
          outputPath={generation.output_path}
          originalUrl={originalUrl.data}
          resultUrl={resultUrl.data}
          strength={strength}
          adjustments={comparing ? NO_ADJUSTMENTS : adjustments}
          live
        />
        <Text style={styles.stamp}>{dateStamp(generation.created_at)}</Text>
        {loadFailed ? (
          <View style={styles.overlay}>
            <Icon name="wifiOff" size={26} color={colors.textMuted} />
            <Text style={styles.overlayText}>{t('edit.loadError')}</Text>
            <Button label={t('edit.retry')} height={44} variant="secondary" onPress={retry} />
          </View>
        ) : (
          <>
            <View style={styles.hold} pointerEvents="none">
              <Icon name="compare" size={14} color={colors.text} />
              <Text style={styles.holdText}>{upper(t('edit.hold'))}</Text>
            </View>
            {sources.isLoading ? <ActivityIndicator style={styles.spinner} color={colors.lime} /> : null}
          </>
        )}
      </Pressable>

      <View style={styles.control}>
        <View style={styles.controlRow}>
          <Text style={styles.controlName}>{upper(name)}</Text>
          <Text style={styles.controlValue}>{formatAdjustment(selected, value)}</Text>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync();
              setAdjustments((prev) => withAdjustment(prev, selected, 0));
            }}
            disabled={value === 0}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={t('edit.resetLabel', { name })}
            accessibilityState={{ disabled: value === 0 }}
          >
            <Text style={[styles.reset, value === 0 && styles.resetDisabled]}>{upper(t('edit.reset'))}</Text>
          </Pressable>
        </View>
        <EditRuler
          value={value}
          min={isBipolar(selected) ? -100 : 0}
          accessibilityLabel={name}
          onChange={(next) => setAdjustments((prev) => withAdjustment(prev, selected, next))}
        />
      </View>

      <EditToolbar adjustments={adjustments} selected={selected} onSelect={setSelected} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black, paddingHorizontal: space.xl, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titleBox: { alignItems: 'center', gap: 2 },
  changes: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56, color: colors.textMuted },
  title: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 20, letterSpacing: 0.68, color: colors.text },
  done: { paddingHorizontal: 16, borderRadius: 12 },
  loadingFrame: { flex: 1, maxHeight: 430 },
  photo: { flex: 1, maxHeight: 430, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.surfaceMuted },
  stamp: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    fontFamily: fonts.label,
    fontSize: 17,
    lineHeight: 19,
    color: '#FF8A4C',
  },
  hold: {
    position: 'absolute',
    right: 12,
    top: 12,
    height: 32,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(11,11,12,0.8)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  holdText: { fontFamily: fonts.label, fontSize: 12, lineHeight: 14, letterSpacing: 1.2, color: colors.text },
  spinner: { position: 'absolute', left: 14, top: 18 },
  overlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(11,11,12,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  overlayText: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 18, color: colors.text },
  control: { gap: 10, marginTop: 2 },
  controlRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  controlName: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56, color: colors.textMuted },
  controlValue: { fontFamily: fonts.label, fontSize: 16, lineHeight: 19, color: colors.lime },
  reset: { fontFamily: fonts.label, fontSize: 12, lineHeight: 14, letterSpacing: 1.2, color: colors.textMuted },
  resetDisabled: { opacity: 0.4 },
});
