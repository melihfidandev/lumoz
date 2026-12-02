import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EffectImage } from '@/components/effects/EffectImage';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { type Catalog, type Effect } from '@/data/effects';
import { privateImage, useSignedUrl } from '@/data/generation';
import { upper } from '@/i18n';
import { localized } from '@/lib/localized';
import { useShootDraft } from '@/lib/shoot/draft';
import type { Generation } from '@/lib/shoot/generate';
import { markShotSeen } from '@/lib/shots/seen';
import { colors, fonts, space } from '@/theme';

import { BalancePill } from './parts';
import { SaveButton } from './SaveButton';
import { StrengthSlider } from './StrengthSlider';
import { commitStrength, useShotExport } from './useShotExport';
import { useStartShot } from './useStartShot';

/** 06 · Sonuç / 06b · Kaydedildi. */
export function ResultView({
  generation,
  effect,
  catalog,
}: {
  generation: Generation;
  effect: Effect | undefined;
  catalog: Catalog | undefined;
}) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { data: resultUrl } = useSignedUrl('results', generation.output_path);
  const { data: originalUrl } = useSignedUrl('originals', generation.input_path);
  const setPhoto = useShootDraft((s) => s.setPhoto);
  const { start, sheets: shotSheets } = useStartShot();

  const [strength, setStrength] = useState(generation.effect_strength);
  const {
    ready,
    saved,
    working,
    save,
    share,
    sheets: exportSheets,
  } = useShotExport({
    id: generation.id,
    originalUrl,
    resultUrl,
    strength,
  });
  const sameInput = { uri: originalUrl ?? '', width: 0, height: 0, inputPath: generation.input_path };

  useEffect(() => markShotSeen(generation.id), [generation.id]);

  const others = catalog ? catalog.trending.filter((e) => e.id !== generation.effect_id) : [];
  const name = effect ? localized(effect.name, i18n.language) : '';

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, space.xl) }]}>
      <View style={styles.header}>
        <IconButton icon="close" onPress={() => router.back()} accessibilityLabel={t('common.close')} />
        <View style={styles.titleBox}>
          <Text style={styles.kicker}>✓ {upper(t('result.ready'))}</Text>
          <Text style={styles.title} accessibilityRole="header">
            {upper(t('result.title'))}
          </Text>
        </View>
        <BalancePill />
      </View>

      <View
        style={styles.photo}
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('result.photoLabel', { name })}
      >
        {originalUrl ? (
          <Image
            source={privateImage('originals', generation.input_path, originalUrl)}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        ) : null}
        {resultUrl ? (
          <Image
            source={privateImage('results', generation.output_path, resultUrl)}
            style={[StyleSheet.absoluteFill, { opacity: strength / 100 }]}
            contentFit="cover"
            transition={250}
          />
        ) : null}
        {!ready ? <ActivityIndicator style={StyleSheet.absoluteFill} color={colors.lime} /> : null}
        <View style={styles.photoTag}>
          <Text style={styles.photoTagText}>
            {upper(name)} · {t('effect.outputValue')}
          </Text>
        </View>
      </View>

      <StrengthSlider value={strength} onChange={setStrength} onCommit={(v) => commitStrength(generation.id, v)} />

      <View style={styles.actions}>
        <SaveButton
          saved={saved}
          busy={working === 'save'}
          disabled={!ready || working !== null}
          onPress={() => void save()}
        />
        <IconButton
          icon="sliders"
          size={58}
          iconSize={22}
          accessibilityLabel={t('result.edit')}
          onPress={() => router.push({ pathname: '/edit/[id]', params: { id: generation.id } })}
        />
        <IconButton
          icon="share"
          size={58}
          iconSize={22}
          accessibilityLabel={t('result.share')}
          onPress={() => void share()}
        />
        <IconButton
          icon="retry"
          size={58}
          iconSize={22}
          accessibilityLabel={t('result.tryAgain', { n: effect?.cost ?? 0 })}
          onPress={() => {
            if (effect && originalUrl) start(effect, sameInput);
          }}
        />
      </View>

      {others.length > 0 ? (
        <View style={styles.another}>
          <Text style={styles.anotherTitle}>{upper(t('result.anotherLook'))}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.rowScroll}
            contentContainerStyle={styles.row}
          >
            {others.map((e) => (
              <Pressable
                key={e.id}
                onPress={() => {
                  Haptics.selectionAsync();
                  if (originalUrl) setPhoto(sameInput);
                  router.push({ pathname: '/shoot/[slug]', params: { slug: e.slug } });
                }}
                accessibilityRole="button"
                accessibilityLabel={localized(e.name, i18n.language)}
                style={({ pressed }) => [styles.mini, pressed && styles.pressed]}
              >
                <EffectImage path={e.cover_path} style={styles.miniImage} />
                <Text style={styles.miniName} numberOfLines={1}>
                  {localized(e.name, i18n.language)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {exportSheets}
      {shotSheets}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black, paddingHorizontal: space.xl, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titleBox: { alignItems: 'center', gap: 2 },
  kicker: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56, color: colors.lime },
  title: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 20, letterSpacing: 0.68, color: colors.text },
  photo: { flex: 1, maxHeight: 392, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.surfaceMuted },
  photoTag: {
    position: 'absolute',
    left: 14,
    top: 14,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(11,11,12,0.8)',
  },
  photoTagText: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.3, color: colors.text },
  actions: { flexDirection: 'row', gap: 10 },
  pressed: { opacity: 0.88 },
  another: { gap: 10 },
  anotherTitle: { fontFamily: fonts.heading, fontSize: 14, lineHeight: 17, letterSpacing: 0.56, color: colors.text },
  rowScroll: { marginHorizontal: -space.xl, flexGrow: 0 },
  row: { gap: 8, paddingHorizontal: space.xl },
  mini: { width: 96, gap: 6 },
  miniImage: { height: 64, borderRadius: 10 },
  miniName: { fontFamily: fonts.body, fontSize: 12, lineHeight: 15, color: colors.textSecondary },
});
