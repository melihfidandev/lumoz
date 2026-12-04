import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EffectCard } from '@/components/effects/EffectCard';
import { LoadError } from '@/components/effects/LoadError';
import { PromoCard } from '@/components/effects/PromoCard';
import { SavedEmptyArt } from '@/components/effects/SavedEmpty';
import { useSavedToggle } from '@/components/effects/useSavedToggle';
import { BottomFade } from '@/components/ui/BottomFade';
import { Button } from '@/components/ui/Button';
import { EmptyIcon, EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { type Catalog, type Effect, useCatalog } from '@/data/effects';
import { useMyShotStats } from '@/data/myShots';
import { upper } from '@/i18n';
import { localized } from '@/lib/localized';
import { relativeDays } from '@/lib/relativeTime';
import { colors, fonts, space } from '@/theme';

type Filter = 'all' | 'saved' | 'new';
const FILTERS: readonly Filter[] = ['all', 'saved', 'new'];
const isFilter = (value: unknown): value is Filter => FILTERS.some((f) => f === value);

const GRID_GAP = 12;

/** Her filtrenin üst satır rengi: All/New lime, Saved turuncu (boşken gri). */
const SAVED_KICKER = '#FF8A4C';

/** 02b / 02c / 02d: tüm görünümler. Aynı ekran, üç filtre + arama. */
export default function LooksScreen() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ filter?: string }>();
  const [filter, setFilter] = useState<Filter>(isFilter(params.filter) ? params.filter : 'all');
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  const { catalog, isError, refetch } = useCatalog();
  const { savedIds, isSaved, toggle } = useSavedToggle();
  const { data: shots } = useMyShotStats();
  const lang = i18n.language;

  const list = useMemo(() => {
    if (!catalog) return [];
    if (filter === 'saved') return savedIds.flatMap((id) => catalog.byId(id) ?? []);
    if (filter === 'new') return catalog.newest;
    return catalog.all;
  }, [catalog, filter, savedIds]);

  const trimmed = query.trim().toLocaleLowerCase(lang);
  const searching = trimmed.length > 0;
  const results = useMemo(
    () => (searching ? list.filter((e) => matches(e, trimmed, lang)) : list),
    [list, searching, trimmed, lang],
  );

  const promo = catalog && !searching ? promoFor(filter, catalog, list, shots?.shotsByEffect) : null;

  // Bu hafta yeni efekt yoksa "0 yeni" yerine nötr "son N görünüm".
  const newKicker =
    catalog && catalog.newThisWeek === 0
      ? t('looks.countLatest', { n: catalog.newest.length })
      : t('looks.countNew', { n: catalog?.newThisWeek ?? 0 });
  const kicker =
    filter === 'all'
      ? { text: t('looks.countAll', { n: catalog?.all.length ?? 0 }), color: colors.lime }
      : filter === 'saved'
        ? {
            text: t('looks.countSaved', { n: savedIds.length }),
            color: savedIds.length > 0 ? SAVED_KICKER : colors.textMuted,
          }
        : { text: newKicker, color: colors.lime };
  const title = t(filter === 'all' ? 'looks.allTitle' : filter === 'saved' ? 'looks.savedTitle' : 'looks.newTitle');

  const choose = (next: Filter) => {
    if (next === filter) return;
    Haptics.selectionAsync();
    setFilter(next);
  };

  const empty = (() => {
    if (isError && !catalog) return <LoadError onRetry={refetch} />;
    if (searching)
      return (
        <EmptyState
          art={
            <EmptyIcon>
              <Icon name="searchEmpty" size={30} color={colors.textMuted} />
            </EmptyIcon>
          }
          title={t('looks.noResultsTitle', { query: query.trim() })}
          text={t('looks.noResultsText')}
          action={
            <Button label={t('looks.clearSearchButton')} onPress={() => setQuery('')} height={48} variant="secondary" />
          }
        />
      );
    if (filter === 'saved')
      return (
        <EmptyState
          gap={22}
          art={<SavedEmptyArt />}
          title={t('looks.savedEmptyTitle')}
          text={t('looks.savedEmptyText')}
          action={
            <Button
              label={t('looks.browseAll')}
              onPress={() => setFilter('all')}
              trailing={<Icon name="arrowRight" size={14} strokeWidth={2.4} color={colors.textOnLime} />}
            />
          }
        />
      );
    return <EmptyState art={null} title={t('looks.newEmptyTitle')} text={t('looks.newEmptyText')} />;
  })();

  const { width } = useWindowDimensions();
  const cardWidth = (width - space.xl * 2 - GRID_GAP) / 2;
  const loading = !catalog && !isError;
  const showEmpty = !catalog || (results.length === 0 && !promo);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.top}>
        <View style={styles.header}>
          <IconButton icon="arrowLeft" onPress={() => router.back()} accessibilityLabel={t('effect.back')} />
          <View style={styles.headerText}>
            <Text style={[styles.kicker, { color: kicker.color }]}>● {upper(kicker.text)}</Text>
            <Text style={styles.title} accessibilityRole="header">
              {upper(title)}
            </Text>
          </View>
        </View>

        <View style={[styles.search, (focused || searching) && styles.searchActive]}>
          <Icon name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={t('looks.search')}
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={t('looks.search')}
            returnKeyType="search"
            autoCorrect={false}
            selectionColor={colors.lime}
            style={styles.input}
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => setQuery('')}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('looks.clearSearch')}
              style={styles.clear}
            >
              <Icon name="close" size={12} strokeWidth={3} color={colors.text} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.chips} accessibilityRole="tablist" accessibilityLabel={t('looks.filter')}>
          {FILTERS.map((f) => {
            const active = f === filter;
            return (
              <Pressable
                key={f}
                onPress={() => choose(f)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[styles.chip, active ? styles.chipActive : styles.chipIdle]}
              >
                <Text style={[styles.chipText, active ? styles.chipTextActive : styles.chipTextIdle]}>
                  {t(f === 'all' ? 'looks.chipAll' : f === 'saved' ? 'looks.chipSaved' : 'looks.chipNew')}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {loading ? (
        <View style={styles.loading}>
          <GridSkeleton />
        </View>
      ) : showEmpty ? (
        <View style={[styles.empty, { paddingBottom: searching ? 120 : 80 }]}>{empty}</View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(e) => e.id}
          numColumns={2}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          columnWrapperStyle={styles.column}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 60 }]}
          ListHeaderComponent={
            promo ? (
              <PromoCard
                effect={promo.effect}
                kicker={promo.kicker(t, lang)}
                actionLabel={t('explore.tryIt')}
                actionIcon="arrowRight"
                onPress={() => router.push({ pathname: '/effect/[slug]', params: { slug: promo.effect.slug } })}
              />
            ) : undefined
          }
          renderItem={({ item }) => (
            <EffectCard
              effect={item}
              width={cardWidth}
              imageHeight={170}
              badge={catalog.isHot(item) ? 'hot' : catalog.isNew(item) ? 'new' : null}
              saved={isSaved(item)}
              onToggleSaved={toggle}
            />
          )}
        />
      )}
      <BottomFade height={90} solidAt={0.85} />
    </View>
  );
}

type Promo = { effect: Effect; kicker: (t: ReturnType<typeof useTranslation>['t'], lang: string) => string };

/** Listenin üstündeki lime kart: MOST POPULAR / MOST USED / JUST DROPPED. */
function promoFor(
  filter: Filter,
  catalog: Catalog,
  list: Effect[],
  shotsByEffect: Map<string, number> | undefined,
): Promo | null {
  if (filter === 'all') {
    const effect = catalog.mostPopular;
    return effect ? { effect, kicker: (t) => t('looks.mostPopular') } : null;
  }
  if (filter === 'new') {
    // Son 7 günde geldiyse JUST DROPPED; daha eskiyse "yeni" iddiası olmadan LATEST LOOK.
    const effect = catalog.newest.at(0);
    if (!effect) return null;
    const key = catalog.isNew(effect) ? 'looks.justDropped' : 'looks.latestLook';
    return { effect, kicker: (t) => t(key, { when: relativeDays(effect.published_at, t) }) };
  }
  // Saved: en çok çektiği kayıtlı görünüm; hiç çekmediyse kart yok.
  let best: { effect: Effect; shots: number } | null = null;
  for (const effect of list) {
    const shots = shotsByEffect?.get(effect.id) ?? 0;
    if (shots > 0 && (!best || shots > best.shots)) best = { effect, shots };
  }
  if (!best) return null;
  const { effect, shots } = best;
  return {
    effect,
    kicker: (t) => (shots === 1 ? t('looks.mostUsedOne') : t('looks.mostUsed', { n: shots })),
  };
}

function matches(effect: Effect, needle: string, lang: string): boolean {
  const fields = [
    localized(effect.name, lang),
    localized(effect.name, 'en'),
    localized(effect.tagline, lang),
    localized(effect.series, lang),
  ];
  return fields.some((field) => field.toLocaleLowerCase(lang).includes(needle));
}

function GridSkeleton() {
  const { width } = useWindowDimensions();
  const card = (width - space.xl * 2 - GRID_GAP) / 2;
  return (
    <View style={styles.skeleton}>
      <Skeleton height={120} radius={18} />
      <View style={styles.skeletonGrid}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width={card} height={195} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  top: { paddingHorizontal: space.xl, gap: 16, paddingBottom: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerText: { flex: 1, gap: 2 },
  kicker: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56 },
  title: { fontFamily: fonts.heading, fontSize: 26, lineHeight: 28, color: colors.text },
  search: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  searchActive: { borderColor: colors.lime },
  input: { flex: 1, height: '100%', fontFamily: fonts.body, fontSize: 14, color: colors.text, padding: 0 },
  clear: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: { flexDirection: 'row', gap: 8 },
  chip: { height: 36, paddingHorizontal: 16, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  chipActive: { backgroundColor: colors.cream },
  chipIdle: { borderWidth: 1, borderColor: colors.borderStrong },
  chipText: { fontSize: 13, lineHeight: 16 },
  chipTextActive: { fontFamily: fonts.bodySemiBold, color: colors.black },
  chipTextIdle: { fontFamily: fonts.bodyMedium, color: colors.textSecondary },
  list: { paddingHorizontal: space.xl, gap: 14 },
  column: { gap: GRID_GAP },
  empty: { flex: 1, justifyContent: 'center', paddingHorizontal: space.xl },
  loading: { flex: 1, paddingHorizontal: space.xl },
  skeleton: { gap: 14 },
  skeletonGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP },
});
