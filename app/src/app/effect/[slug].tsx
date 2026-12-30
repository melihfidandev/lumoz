import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { BeforeAfter } from '@/components/effects/BeforeAfter';
import { EffectTip } from '@/components/effects/EffectTip';
import { LoadError } from '@/components/effects/LoadError';
import { useSavedToggle } from '@/components/effects/useSavedToggle';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { type Effect, useCatalog } from '@/data/effects';
import { upper, upperName } from '@/i18n';
import { useScreenInsets } from '@/lib/insets';
import { localized } from '@/lib/localized';
import { colors, fonts, space } from '@/theme';

/** 03 · Efekt detayı: hazır önce/sonra örneği, açıklama, maliyet/süre/çıktı, kullan. */
export default function EffectDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useScreenInsets();
  const { t } = useTranslation();
  const { catalog, isError, refetch } = useCatalog();
  const effect = catalog?.bySlug(slug);

  const back = <IconButton icon="arrowLeft" onPress={() => router.back()} accessibilityLabel={t('effect.back')} />;

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, space.xl) }]}>
      {effect ? (
        <Detail effect={effect} back={back} />
      ) : (
        <>
          <View style={styles.topBar}>{back}</View>
          <View style={styles.center}>
            {catalog ? (
              <EmptyState
                art={null}
                title={t('effect.notFoundTitle')}
                text={t('effect.notFoundText')}
                action={
                  <Button
                    label={t('looks.browseAll')}
                    onPress={() => router.replace({ pathname: '/looks', params: { filter: 'all' } })}
                  />
                }
              />
            ) : isError ? (
              <LoadError onRetry={refetch} />
            ) : (
              <Skeleton height={400} radius={20} />
            )}
          </View>
        </>
      )}
    </View>
  );
}

function Detail({ effect, back }: { effect: Effect; back: ReactNode }) {
  const { t, i18n } = useTranslation();
  const { isSaved, toggle } = useSavedToggle();
  const saved = isSaved(effect);
  const lang = i18n.language;
  const series = localized(effect.series, lang);

  const shoot = (source: 'library' | 'camera') =>
    router.push({ pathname: '/shoot/[slug]', params: { slug: effect.slug, source } });

  return (
    <>
      <View style={styles.topBar}>
        {back}
        <View style={styles.titleBox}>
          {series ? <Text style={styles.series}>{upper(series)}</Text> : null}
          <Text style={styles.name} numberOfLines={1} accessibilityRole="header">
            {upperName(localized(effect.name, lang))}
          </Text>
        </View>
        <IconButton
          icon="heartOutline"
          filled={saved}
          color={saved ? colors.orange : colors.text}
          selected={saved}
          accessibilityLabel={t(saved ? 'effect.unsave' : 'effect.save')}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            toggle(effect, !saved);
          }}
        />
      </View>

      <BeforeAfter beforePath={effect.before_path} afterPath={effect.after_path} />

      <Text style={styles.description}>{localized(effect.description, lang)}</Text>

      <View style={styles.stats}>
        <Stat label={t('effect.cost')}>
          <View style={styles.cost} accessible accessibilityLabel={t('effect.costLabel', { n: effect.cost })}>
            <Icon name="bolt" size={15} color={colors.lime} filled />
            <Text style={[styles.statValue, { color: colors.lime }]}>{effect.cost}</Text>
          </View>
        </Stat>
        <Stat label={t('effect.time')}>
          <Text style={styles.statValue}>{t('effect.timeValue', { n: effect.est_seconds })}</Text>
        </Stat>
        <Stat label={t('effect.output')}>
          <Text style={styles.statValue}>{t('effect.outputValue')}</Text>
        </Stat>
      </View>

      <EffectTip effect={effect} />

      <View style={styles.actions}>
        <IconButton
          icon="camera"
          size={58}
          iconSize={22}
          accessibilityLabel={t('effect.takeSelfie')}
          onPress={() => {
            Haptics.selectionAsync();
            shoot('camera');
          }}
        />
        <Button
          label={t('effect.useLook')}
          height={58}
          stretch
          onPress={() => shoot('library')}
          trailing={<Icon name="arrowRight" size={18} strokeWidth={2.4} color={colors.textOnLime} />}
        />
      </View>
    </>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{upper(label)}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black, paddingHorizontal: space.xl, gap: 18 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  titleBox: { flex: 1, alignItems: 'center', gap: 2 },
  series: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56, color: colors.lime },
  name: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 20, letterSpacing: 0.68, color: colors.text },
  description: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: '#B4B4B0' },
  stats: { flexDirection: 'row', gap: 8 },
  stat: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  statLabel: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.3, color: colors.textMuted },
  statValue: { fontFamily: fonts.heading, fontSize: 18, lineHeight: 22, color: colors.text },
  cost: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 'auto' },
  center: { flex: 1, justifyContent: 'center' },
});
