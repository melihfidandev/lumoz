import { FlashList } from '@shopify/flash-list';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadError } from '@/components/effects/LoadError';
import { GalleryEmpty } from '@/components/gallery/GalleryEmpty';
import { GalleryHeader } from '@/components/gallery/GalleryHeader';
import { ShotTile, type TileSize } from '@/components/gallery/ShotTile';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { type Catalog, useCatalog } from '@/data/effects';
import { type Shot, useGallery } from '@/data/gallery';
import { useMyShotStats } from '@/data/myShots';
import { upper } from '@/i18n';
import { localized } from '@/lib/localized';
import { dayLabel } from '@/lib/shots/format';
import { buildGalleryRows, type GalleryRow } from '@/lib/shots/layout';
import { useSeenShots } from '@/lib/shots/seen';
import { colors, fonts, size, space } from '@/theme';

/** NEW rozeti: bittiği halde hiç açılmamış ve son 7 günde bitmiş çekim. */
const NEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/** 07 · Galeri ("My shots"). Boş (07-2), işleniyor kartı (07-3), yükleniyor ve hata hâlleriyle. */
export default function GalleryScreen() {
  const insets = useSafeAreaInsets();
  const { data: stats, refetch: refetchStats } = useMyShotStats();
  const gallery = useGallery();
  const { refetch: refetchGallery } = gallery;

  // Sekmeye her dönüşte tazele (Realtime arka planda kopmuş olabilir).
  useFocusEffect(
    useCallback(() => {
      void refetchGallery();
      void refetchStats();
    }, [refetchGallery, refetchStats]),
  );
  const { catalog } = useCatalog();
  const { shots } = gallery;
  // Yenileme göstergesi sadece kullanıcı aşağı çektiğinde döner. Sekmeye dönüşteki arka plan
  // yenilemesi de `isRefetching` yapar; göstergeye bağlansaydı iOS listeyi aşağı itip geri çekerdi.
  const [pulling, setPulling] = useState(false);

  const padding = {
    paddingTop: insets.top,
    paddingBottom: insets.bottom + size.tabBarHeight + space.xxxl * 2,
  };

  if (!shots || shots.length === 0) {
    return (
      <View style={[styles.root, styles.content, padding, styles.fill]}>
        <GalleryHeader stats={stats} />
        {shots ? (
          <GalleryEmpty />
        ) : gallery.isError ? (
          <View style={styles.center}>
            <LoadError onRetry={() => void gallery.refetch()} />
          </View>
        ) : (
          <GallerySkeleton />
        )}
      </View>
    );
  }

  return (
    <GalleryList
      shots={shots}
      catalog={catalog}
      stats={stats}
      fetchedAt={gallery.dataUpdatedAt}
      padding={padding}
      refreshing={pulling}
      onRefresh={() => {
        setPulling(true);
        void gallery.refetch().finally(() => setPulling(false));
      }}
      onEndReached={() => {
        if (gallery.hasNextPage && !gallery.isFetchingNextPage) void gallery.fetchNextPage();
      }}
    />
  );
}

type GalleryListProps = {
  shots: Shot[];
  catalog: Catalog | undefined;
  stats: { shots: number; looks: number; used: number } | undefined;
  /** "Bugün/Dün" ve NEW hesabının referans zamanı (render sırasında Date.now() çağrılmaz). */
  fetchedAt: number;
  padding: { paddingTop: number; paddingBottom: number };
  refreshing: boolean;
  onRefresh: () => void;
  onEndReached: () => void;
};

function GalleryList(props: GalleryListProps) {
  const { shots, catalog, stats, fetchedAt, padding, refreshing, onRefresh, onEndReached } = props;
  const { t, i18n } = useTranslation();
  const seen = useSeenShots();
  const rows = useMemo(() => buildGalleryRows(shots), [shots]);

  const tileFor = (shot: Shot, tileSize: TileSize) => {
    const effect = catalog?.byId(shot.effect_id);
    const finishedAt = Date.parse(shot.completed_at ?? shot.created_at);
    const isNew = shot.status === 'succeeded' && !seen.has(shot.id) && fetchedAt - finishedAt < NEW_WINDOW_MS;
    return (
      <ShotTile
        key={shot.id}
        shot={shot}
        size={tileSize}
        name={effect ? localized(effect.name, i18n.language) : ''}
        estSeconds={effect?.est_seconds ?? 15}
        isNew={isNew}
        onPress={() =>
          shot.status === 'succeeded'
            ? router.push({ pathname: '/shots/[id]', params: { id: shot.id } })
            : router.push({ pathname: '/shot/[id]', params: { id: shot.id } })
        }
      />
    );
  };

  const renderRow = ({ item }: { item: GalleryRow }) => {
    if (item.kind === 'day') {
      return (
        <Text style={[styles.day, { paddingTop: item.first ? 18 : 8 }]} accessibilityRole="header">
          {upper(dayLabel(item.iso, t, i18n.language, fetchedAt))}
        </Text>
      );
    }
    if (item.kind === 'mosaic') {
      const [hero, top, bottom] = item.shots;
      return (
        <View style={styles.row}>
          <View style={styles.half}>{hero ? tileFor(hero, 'hero') : null}</View>
          <View style={[styles.half, styles.stack]}>
            {top ? tileFor(top, 'stack') : <View style={styles.stackSpacer} />}
            {bottom ? tileFor(bottom, 'stack') : <View style={styles.stackSpacer} />}
          </View>
        </View>
      );
    }
    return (
      <View style={styles.row}>
        {[0, 1, 2].map((i) => {
          const shot = item.shots[i];
          return (
            <View key={shot?.id ?? `empty-${i}`} style={styles.third}>
              {shot ? tileFor(shot, 'grid') : null}
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <FlashList
      data={rows}
      renderItem={renderRow}
      keyExtractor={(row) => row.key}
      getItemType={(row) => row.kind}
      extraData={seen}
      style={styles.root}
      contentContainerStyle={{ ...padding, paddingHorizontal: space.xl }}
      ListHeaderComponent={<GalleryHeader stats={stats} />}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.6}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.textMuted} />}
    />
  );
}

function GallerySkeleton() {
  return (
    <View style={styles.skeleton} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Skeleton width={120} height={16} radius={6} />
      <View style={styles.row}>
        <View style={styles.half}>
          <Skeleton height={220} radius={14} />
        </View>
        <View style={[styles.half, styles.stack]}>
          <Skeleton height={105} radius={14} />
          <Skeleton height={105} radius={14} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  content: { paddingHorizontal: space.xl, gap: 18 },
  fill: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', paddingBottom: 120 },
  day: {
    paddingBottom: 18,
    fontFamily: fonts.label,
    fontSize: 14,
    lineHeight: 16,
    letterSpacing: 1.4,
    color: colors.textMuted,
  },
  row: { flexDirection: 'row', gap: 10, paddingBottom: 10 },
  half: { flex: 1 },
  third: { flex: 1 },
  stack: { gap: 10 },
  stackSpacer: { height: 105 },
  skeleton: { gap: 18 },
});
