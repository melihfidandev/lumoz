import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FlatList,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSavedToggle } from '@/components/effects/useSavedToggle';
import { ShotSheets, type ShotSheet } from '@/components/gallery/ShotSheets';
import { SaveButton } from '@/components/shoot/SaveButton';
import { StrengthSlider } from '@/components/shoot/StrengthSlider';
import { commitStrength, useShotExport } from '@/components/shoot/useShotExport';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { type Effect, useCatalog } from '@/data/effects';
import { reportShot, type Shot, useDeleteShot, useGallery } from '@/data/gallery';
import { privateImage, useGeneration, useSignedUrl } from '@/data/generation';
import { useMyShotStats } from '@/data/myShots';
import { upper } from '@/i18n';
import { localized } from '@/lib/localized';
import { useShootDraft } from '@/lib/shoot/draft';
import { dateStamp, shortDate } from '@/lib/shots/format';
import { markShotSeen } from '@/lib/shots/seen';
import { colors, fonts, space } from '@/theme';

/** 07b · Fotoğraf detayı: galerideki biten çekimler arasında yana kaydırılır. */
export default function ShotDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const gallery = useGallery();
  const single = useGeneration(id);
  const { data: stats } = useMyShotStats();
  const { catalog } = useCatalog();
  const { isSaved, toggle } = useSavedToggle();
  const setPhoto = useShootDraft((s) => s.setPhoto);
  const deleteShot = useDeleteShot();

  const pages = useMemo<Shot[]>(() => {
    const done = gallery.shots?.filter((s) => s.status === 'succeeded') ?? [];
    if (done.some((s) => s.id === id)) return done;
    return single.data ? [single.data] : [];
  }, [gallery.shots, single.data, id]);

  const [currentId, setCurrentId] = useState(id);
  const [strengths, setStrengths] = useState<Record<string, number>>({});
  const [sizes, setSizes] = useState<Record<string, number>>({});
  const [sheet, setSheet] = useState<ShotSheet>('none');
  const [pagerHeight, setPagerHeight] = useState(0);

  const found = pages.find((s) => s.id === currentId);
  const current = found ?? pages[0];
  const index = current ? pages.indexOf(current) : 0;
  const total = Math.max(stats?.shots ?? 0, pages.length);
  const effect = current ? catalog?.byId(current.effect_id) : undefined;
  const name = effect ? localized(effect.name, i18n.language) : '';
  const strength = current ? (strengths[current.id] ?? current.effect_strength) : 100;

  const { data: resultUrl } = useSignedUrl('results', current?.output_path);
  const { data: originalUrl } = useSignedUrl('originals', current?.input_path);
  const {
    ready,
    saved,
    working,
    save,
    share,
    sheets: exportSheets,
  } = useShotExport({
    id: current?.id ?? id,
    originalUrl,
    resultUrl,
    strength,
  });

  // Sadece gerçekten açılan çekim "görüldü" sayılır (silinince listede kayan sıradaki değil).
  useEffect(() => {
    if (found) markShotSeen(found.id);
  }, [found]);

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = pages[Math.round(e.nativeEvent.contentOffset.x / width)];
    if (next && next.id !== currentId) {
      Haptics.selectionAsync();
      setCurrentId(next.id);
    }
  };

  const sizeValue = current && sizes[current.id] ? `HD · ${sizes[current.id]}` : 'HD';

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, space.xl) }]}>
      <View style={styles.header}>
        <IconButton icon="arrowLeft" onPress={() => router.back()} accessibilityLabel={t('shot.back')} />
        <View style={styles.titleBox} accessible accessibilityRole="header">
          <Text style={styles.counter}>{current ? `${index + 1} / ${total}` : ''}</Text>
          <Text style={styles.title} numberOfLines={1}>
            {upper(name)}
          </Text>
        </View>
        <IconButton icon="more" onPress={() => setSheet('menu')} accessibilityLabel={t('shot.more')} />
      </View>

      <View style={styles.pager} onLayout={(e: LayoutChangeEvent) => setPagerHeight(e.nativeEvent.layout.height)}>
        {pagerHeight > 0 && pages.length > 0 ? (
          <FlatList
            data={pages}
            keyExtractor={(s) => s.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={Math.max(
              0,
              pages.findIndex((s) => s.id === id),
            )}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            onMomentumScrollEnd={onScrollEnd}
            initialNumToRender={1}
            windowSize={3}
            renderItem={({ item }) => {
              const itemEffect = catalog?.byId(item.effect_id);
              return (
                <ShotPage
                  shot={item}
                  width={width}
                  height={pagerHeight}
                  strength={strengths[item.id] ?? item.effect_strength}
                  effect={itemEffect}
                  saved={itemEffect ? isSaved(itemEffect) : false}
                  onToggleSaved={(e, next) => toggle(e, next)}
                  onSize={(max) => setSizes((prev) => (prev[item.id] === max ? prev : { ...prev, [item.id]: max }))}
                />
              );
            }}
          />
        ) : (
          <View style={styles.pagerPlaceholder}>
            <Skeleton height={pagerHeight || 420} radius={20} />
          </View>
        )}
      </View>

      <StrengthSlider
        value={strength}
        onChange={(v) => current && setStrengths((prev) => ({ ...prev, [current.id]: v }))}
        onCommit={(v) => current && commitStrength(current.id, v)}
      />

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
          onPress={() => current && router.push({ pathname: '/edit/[id]', params: { id: current.id } })}
        />
        <IconButton
          icon="share"
          size={58}
          iconSize={22}
          accessibilityLabel={t('result.share')}
          onPress={() => void share()}
        />
        <Pressable
          onPress={() => setSheet('delete')}
          accessibilityRole="button"
          accessibilityLabel={t('shotMenu.delete')}
          style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
        >
          <Icon name="trash" size={22} color={colors.orange} />
        </Pressable>
      </View>

      <Pressable
        onPress={() => {
          if (!effect) return;
          setPhoto(null);
          router.push({ pathname: '/shoot/[slug]', params: { slug: effect.slug } });
        }}
        accessibilityRole="button"
        style={({ pressed }) => [styles.again, pressed && styles.pressed]}
      >
        <Icon name="retry" size={18} color={colors.text} />
        <Text style={styles.againText}>{t('shot.useAgain')}</Text>
      </Pressable>

      {current ? (
        <ShotSheets
          sheet={sheet}
          onSheet={setSheet}
          name={name}
          info={{ date: shortDate(current.created_at, i18n.language), size: sizeValue, cost: current.cost }}
          onReport={(reason) => reportShot(current.id, reason)}
          onDelete={async () => {
            await deleteShot.mutateAsync(current);
            setSheet('none');
            router.back();
          }}
        />
      ) : null}
      {exportSheets}
    </View>
  );
}

type ShotPageProps = {
  shot: Shot;
  width: number;
  height: number;
  strength: number;
  effect: Effect | undefined;
  saved: boolean;
  onToggleSaved: (effect: Effect, save: boolean) => void;
  onSize: (maxEdge: number) => void;
};

/** Tek sayfa: orijinalin üstünde AI sonucu `strength` opaklıkla; tarih damgası ve kalp. */
function ShotPage({ shot, width, height, strength, effect, saved, onToggleSaved, onSize }: ShotPageProps) {
  const { t, i18n } = useTranslation();
  const { data: resultUrl } = useSignedUrl('results', shot.output_path);
  const { data: originalUrl } = useSignedUrl('originals', shot.input_path);
  const name = effect ? localized(effect.name, i18n.language) : '';
  return (
    <View style={{ width, height, paddingHorizontal: space.xl }}>
      <View
        style={styles.photo}
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('gallery.shotLabel', { name, date: dateStamp(shot.created_at) })}
      >
        {originalUrl ? (
          <Image
            source={privateImage('originals', shot.input_path, originalUrl)}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        ) : null}
        <Image
          source={privateImage('results', shot.output_path, resultUrl)}
          style={[StyleSheet.absoluteFill, { opacity: strength / 100 }]}
          contentFit="cover"
          transition={200}
          onLoad={(e) => onSize(Math.max(e.source.width, e.source.height))}
        />
        <Text style={styles.stamp}>{dateStamp(shot.created_at)}</Text>
      </View>
      {effect ? (
        <Pressable
          onPress={() => {
            Haptics.selectionAsync();
            onToggleSaved(effect, !saved);
          }}
          accessibilityRole="button"
          accessibilityLabel={t(saved ? 'shot.unsave' : 'shot.save', { name })}
          accessibilityState={{ selected: saved }}
          hitSlop={6}
          style={styles.heart}
        >
          <Icon
            name={saved ? 'heart' : 'heartOutline'}
            size={18}
            filled={saved}
            color={saved ? colors.orange : colors.text}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black, paddingHorizontal: space.xl, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  titleBox: { flex: 1, alignItems: 'center', gap: 2 },
  counter: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56, color: colors.textMuted },
  title: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 20, letterSpacing: 0.68, color: colors.text },
  pager: { flex: 1, marginHorizontal: -space.xl },
  pagerPlaceholder: { paddingHorizontal: space.xl },
  photo: { flex: 1, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.surfaceMuted },
  stamp: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    fontFamily: fonts.label,
    fontSize: 17,
    lineHeight: 19,
    color: '#FF8A4C',
  },
  heart: {
    position: 'absolute',
    right: space.xl + 12,
    top: 12,
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(11,11,12,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flexDirection: 'row', gap: 10 },
  delete: {
    width: 58,
    height: 58,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#4A2416',
    backgroundColor: '#1C120D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.85 },
  again: {
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#2F2F34',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  againText: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 18, color: colors.text },
});
