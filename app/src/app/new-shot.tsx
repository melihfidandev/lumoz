import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EffectCard } from '@/components/effects/EffectCard';
import { PromoCard } from '@/components/effects/PromoCard';
import { SectionHeader } from '@/components/effects/SectionHeader';
import { useSavedToggle } from '@/components/effects/useSavedToggle';
import { Icon } from '@/components/ui/Icon';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { type Catalog, type Effect, useCatalog } from '@/data/effects';
import { useMyShotStats } from '@/data/myShots';
import { upper } from '@/i18n';
import { relativeDays } from '@/lib/relativeTime';
import { colors, fonts, space } from '@/theme';

const ROW_COUNT = 8;


/**
 * "+" → New shot paneli.
 * 02e: son kullanılan görünüm (LAST USED) + kaydedilenler.
 * 02e-2 (yeni kullanıcı): bu haftanın favorisi + trend görünümler.
 */
export default function NewShotSheet() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { catalog } = useCatalog();

  return (
    // collapsable={false}: native form sheet tek bir kök görünüm bekliyor (yoksa yatay kaydırma
    // listesini sayfanın kaydırıcısı sanıp yerleşimi bozuyor).
    // Alt boşluk: native sheet güvenli alanı zaten ekliyor; tasarımdaki 34 = ev çubuğu payı.
    <View collapsable={false} style={[styles.root, { paddingBottom: insets.bottom > 0 ? 0 : 34 }]}>
      <View style={styles.heading}>
        <Text style={styles.kicker}>● {upper(t('newShot.kicker'))}</Text>
        <Text style={styles.title} accessibilityRole="header">
          {upper(t('newShot.title'))}
        </Text>
      </View>

      {catalog ? (
        <Content catalog={catalog} />
      ) : (
        <>
          <Skeleton height={120} radius={18} />
          <Skeleton height={200} />
        </>
      )}

      <Pressable
        onPress={() => router.replace({ pathname: '/looks', params: { filter: 'all' } })}
        accessibilityRole="link"
        style={styles.browse}
      >
        <Text style={styles.browseText}>{t('newShot.browseAll')}</Text>
        <Icon name="arrowRight" size={14} strokeWidth={2.4} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

function Content({ catalog }: { catalog: Catalog }) {
  const { t } = useTranslation();
  const { data: shots } = useMyShotStats();
  const { savedIds, isSaved, toggle } = useSavedToggle();

  const last = shots?.lastUsed ? catalog.byId(shots.lastUsed.effectId) : undefined;
  const lastAt = shots?.lastUsed?.at;
  const saved = savedIds.flatMap((id) => catalog.byId(id) ?? []);
  const rowIsSaved = saved.length > 0;
  const row: Effect[] = rowIsSaved ? saved : catalog.trending;
  // Panel, açılan ekranla yer değiştirir: "geri" Keşfet'e döner, panel arkada açık kalmaz.
  const openDetail = (e: Effect) => router.replace({ pathname: '/effect/[slug]', params: { slug: e.slug } });

  return (
    <>
      {last && lastAt ? (
        <PromoCard
          effect={last}
          kicker={t('newShot.lastUsed', { when: relativeDays(lastAt, t) })}
          actionLabel={t('newShot.shootAgain')}
          actionIcon="camera"
          onPress={() => router.replace({ pathname: '/shoot/[slug]', params: { slug: last.slug, source: 'camera' } })}
        />
      ) : catalog.mostPopular ? (
        <PromoCard
          effect={catalog.mostPopular}
          kicker={t('newShot.mostPopular')}
          actionLabel={t('newShot.tryIt')}
          actionIcon="arrowRight"
          onPress={() => catalog.mostPopular && openDetail(catalog.mostPopular)}
        />
      ) : null}

      <SectionHeader
        title={t(rowIsSaved ? 'explore.saved' : 'explore.trending')}
        marker={rowIsSaved ? colors.orange : colors.lime}
        spaced={false}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.rowScroll}
        contentContainerStyle={styles.row}
      >
        {row.slice(0, ROW_COUNT).map((e) => (
          <EffectCard
            key={e.id}
            effect={e}
            width={138}
            imageHeight={172}
            badge={catalog.isHot(e) ? 'hot' : catalog.isNew(e) ? 'new' : null}
            saved={isSaved(e)}
            onToggleSaved={toggle}
            onPress={() => openDetail(e)}
          />
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.surface, paddingTop: 28, paddingHorizontal: space.xl, gap: 18 },
  heading: { gap: 4 },
  kicker: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56, color: colors.lime },
  title: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 25, letterSpacing: 0.48, color: colors.text },
  // Sabit yükseklik: 172 görsel + 8 boşluk + 17 ad satırı.
  rowScroll: { marginHorizontal: -space.xl, marginTop: -6, height: 197, flexGrow: 0 },
  row: { gap: 12, paddingHorizontal: space.xl },
  browse: { height: 44, marginTop: -6, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  browseText: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 18, color: colors.textMuted },
});
