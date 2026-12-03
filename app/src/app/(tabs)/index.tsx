import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { CreditBadge } from '@/components/CreditBadge';
import { EffectCard } from '@/components/effects/EffectCard';
import { FeaturedLook } from '@/components/effects/FeaturedLook';
import { LoadError } from '@/components/effects/LoadError';
import { SavedEmptyRow } from '@/components/effects/SavedEmpty';
import { SectionHeader } from '@/components/effects/SectionHeader';
import { useSavedToggle } from '@/components/effects/useSavedToggle';
import { LogoAnchor } from '@/components/system/Splash';
import { Screen } from '@/components/ui/Screen';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { useCreditBalance } from '@/data/balance';
import { type Catalog, type Effect, useCatalog } from '@/data/effects';
import { upper } from '@/i18n';
import { colors, fonts, space } from '@/theme';

const GRID_GAP = 12;
const ROW_CARD = 138;
const TRENDING_COUNT = 4;
const ROW_COUNT = 8;

type LooksFilter = 'all' | 'saved' | 'new';
const openLooks = (filter: LooksFilter) => router.push({ pathname: '/looks', params: { filter } });

export default function ExploreScreen() {
  const { t } = useTranslation();
  const { data: balance } = useCreditBalance();
  const { catalog, isLoading, isError, refetch } = useCatalog();

  return (
    <Screen gap={18}>
      <View style={styles.header}>
        <LogoAnchor>
          <Text variant="logo">Lumoz</Text>
        </LogoAnchor>
        <CreditBadge balance={balance?.total} />
      </View>
      <View style={styles.hero}>
        <Text style={styles.kicker}>● {upper(t('explore.kicker'))}</Text>
        <Text style={styles.headline} accessibilityRole="header">
          {upper(t('explore.headline'))}
        </Text>
      </View>

      {catalog ? (
        <Sections catalog={catalog} />
      ) : isError ? (
        <View style={styles.error}>
          <LoadError onRetry={refetch} />
        </View>
      ) : isLoading ? (
        <ExploreSkeleton />
      ) : null}
    </Screen>
  );
}

function Sections({ catalog }: { catalog: Catalog }) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const { savedIds, isSaved, toggle } = useSavedToggle();
  const gridCard = (width - space.xl * 2 - GRID_GAP) / 2;

  const badgeOf = (e: Effect) => (catalog.isHot(e) ? 'hot' : catalog.isNew(e) ? 'new' : null);
  const saved = savedIds.flatMap((id) => catalog.byId(id) ?? []);

  const row = (effects: Effect[]) => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.rowScroll}
      contentContainerStyle={styles.row}
    >
      {effects.slice(0, ROW_COUNT).map((e) => (
        <EffectCard
          key={e.id}
          effect={e}
          width={ROW_CARD}
          imageHeight={172}
          badge={badgeOf(e)}
          saved={isSaved(e)}
          onToggleSaved={toggle}
        />
      ))}
    </ScrollView>
  );

  return (
    <>
      {catalog.featured ? <FeaturedLook effect={catalog.featured} /> : null}

      <SectionHeader
        title={t('explore.trending')}
        marker={colors.lime}
        seeAllLabel={t('explore.seeAll')}
        onSeeAll={() => openLooks('all')}
      />
      <View style={styles.grid}>
        {catalog.trending.slice(0, TRENDING_COUNT).map((e) => (
          <EffectCard
            key={e.id}
            effect={e}
            width={gridCard}
            imageHeight={170}
            badge={badgeOf(e)}
            saved={isSaved(e)}
            onToggleSaved={toggle}
          />
        ))}
      </View>

      <SectionHeader
        title={t('explore.saved')}
        marker={colors.orange}
        seeAllLabel={saved.length > 0 ? t('explore.seeAll') : undefined}
        onSeeAll={() => openLooks('saved')}
      />
      {saved.length > 0 ? row(saved) : <SavedEmptyRow previews={catalog.trending} onPress={() => openLooks('all')} />}

      <SectionHeader
        title={t('explore.newLooks')}
        marker={colors.lime}
        seeAllLabel={t('explore.seeAll')}
        onSeeAll={() => openLooks('new')}
      />
      {row(catalog.newest)}
    </>
  );
}

function ExploreSkeleton() {
  const { width } = useWindowDimensions();
  const gridCard = (width - space.xl * 2 - GRID_GAP) / 2;
  return (
    <View style={styles.skeleton} accessibilityLabel="Loading">
      <Skeleton height={200} radius={20} />
      <Skeleton width={160} height={19} radius={4} />
      <View style={styles.grid}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width={gridCard} height={195} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hero: { gap: 6 },
  kicker: { fontFamily: fonts.label, fontSize: 14, lineHeight: 16, letterSpacing: 1.68, color: colors.lime },
  headline: { fontFamily: fonts.heading, fontSize: 34, lineHeight: 35, letterSpacing: -0.34, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GRID_GAP, rowGap: 14 },
  rowScroll: { marginHorizontal: -space.xl },
  row: { gap: GRID_GAP, paddingHorizontal: space.xl },
  skeleton: { gap: 18 },
  error: { paddingTop: 40 },
});
