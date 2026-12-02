import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Stripes } from '@/components/shoot/parts';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { Shot } from '@/data/gallery';
import { privateImage, useSignedUrl } from '@/data/generation';
import { upper } from '@/i18n';
import { estimateProgress, remainingSeconds, useNow } from '@/lib/shoot/progress';
import { dateStamp } from '@/lib/shots/format';
import { colors, fonts } from '@/theme';

/** hero = mozaikteki büyük kart (220) · stack = sağdaki küçükler (105) · grid = 3 sütun (130). */
export type TileSize = 'hero' | 'stack' | 'grid';

const HEIGHT: Record<TileSize, number> = { hero: 220, stack: 105, grid: 130 };

type ShotTileProps = {
  shot: Shot;
  size: TileSize;
  name: string;
  estSeconds: number;
  isNew: boolean;
  onPress: () => void;
};

export function ShotTile({ shot, size, name, estSeconds, isNew, onPress }: ShotTileProps) {
  const { t } = useTranslation();
  const active = shot.status === 'pending' || shot.status === 'processing';
  const failed = shot.status === 'failed';
  const now = useNow(active, 500);
  const percent = active ? estimateProgress(shot.created_at, estSeconds, now) : 100;

  const label = active
    ? t('gallery.developingLabel', { name, n: percent })
    : failed
      ? t('gallery.failedLabel', { name })
      : t('gallery.shotLabel', { name, date: dateStamp(shot.created_at) }) + (isNew ? `, ${t('gallery.new')}` : '');

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.tile,
        { height: HEIGHT[size] },
        (active || failed) && styles.bordered,
        pressed && styles.pressed,
      ]}
    >
      {active ? (
        <Developing shot={shot} name={name} percent={percent} estSeconds={estSeconds} now={now} size={size} />
      ) : failed ? (
        <Failed shot={shot} name={name} size={size} />
      ) : (
        <Done shot={shot} size={size} isNew={isNew} />
      )}
    </Pressable>
  );
}

function Done({ shot, size, isNew }: { shot: Shot; size: TileSize; isNew: boolean }) {
  const { t } = useTranslation();
  const { data: url } = useSignedUrl('results', shot.output_path);
  return (
    <>
      <Image
        source={privateImage('results', shot.output_path, url)}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={180}
        recyclingKey={shot.id}
      />
      {isNew ? (
        <View style={styles.newBadge}>
          <Text style={styles.newText}>{upper(t('gallery.new'))}</Text>
        </View>
      ) : null}
      {size !== 'grid' ? (
        <Text style={[styles.stamp, size === 'hero' ? styles.stampHero : styles.stampStack]}>
          {dateStamp(shot.created_at)}
        </Text>
      ) : null}
    </>
  );
}

type DevelopingProps = { shot: Shot; name: string; percent: number; estSeconds: number; now: number; size: TileSize };

function Developing({ shot, name, percent, estSeconds, now, size }: DevelopingProps) {
  const { t } = useTranslation();
  return (
    <>
      <Stripes color="#19191C" count={Math.ceil(HEIGHT[size] / 6)} />
      <View style={[styles.developed, { height: `${percent}%` }]} />
      <Tag text={size === 'grid' ? '' : t('gallery.developing')} color={colors.lime} />
      <View style={styles.bottom}>
        <Text style={[styles.name, size === 'grid' && styles.nameSmall]} numberOfLines={1}>
          {name}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.meta}>{percent}%</Text>
          <Text style={styles.meta}>~{remainingSeconds(shot.created_at, estSeconds, now)}S</Text>
        </View>
      </View>
    </>
  );
}

function Failed({ shot, name, size }: { shot: Shot; name: string; size: TileSize }) {
  const { t } = useTranslation();
  const rejected = shot.error_code === 'content_filtered';
  if (size === 'grid') {
    return (
      <>
        <Stripes color="#19191C" count={Math.ceil(HEIGHT[size] / 6)} />
        <View style={styles.center}>
          {rejected ? <Icon name="eyeOff" size={26} color={colors.textMuted} /> : <Text style={styles.sad}>:(</Text>}
        </View>
        {shot.refunded_at ? (
          <View style={[styles.bottom, styles.refundSmall]}>
            <Icon name="refund" size={12} color={colors.textMuted} strokeWidth={2.4} />
            <Icon name="bolt" size={11} color={colors.textMuted} filled />
            <Text style={styles.meta}>{shot.cost}</Text>
          </View>
        ) : null}
      </>
    );
  }
  return (
    <>
      <Stripes color="#19191C" count={Math.ceil(HEIGHT[size] / 6)} />
      <Tag text={t(rejected ? 'failure.notAllowed' : 'failure.jammed')} color={colors.textMuted} />
      <View style={styles.bottom}>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        {shot.refunded_at ? (
          <View style={styles.metaRow}>
            <Text style={styles.meta}>{upper(t('gallery.refunded'))}</Text>
            <View style={styles.refund}>
              <Icon name="bolt" size={11} color={colors.textMuted} filled />
              <Text style={styles.meta}>{shot.cost}</Text>
            </View>
          </View>
        ) : null}
      </View>
    </>
  );
}

function Tag({ text, color }: { text: string; color: string }) {
  return (
    <View style={styles.tag}>
      <Text style={[styles.tagText, { color }]} numberOfLines={1}>
        {text ? `● ${upper(text)}` : '●'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.surfaceMuted },
  bordered: { borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: '#141416' },
  pressed: { opacity: 0.85 },
  newBadge: {
    position: 'absolute',
    left: 10,
    top: 10,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: colors.lime,
  },
  newText: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, color: colors.black },
  stamp: { position: 'absolute', right: 10, fontFamily: fonts.label, color: '#FF8A4C' },
  stampHero: { bottom: 10, fontSize: 14, lineHeight: 16 },
  stampStack: { bottom: 8, fontSize: 13, lineHeight: 15 },
  developed: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    borderBottomWidth: 2,
    borderBottomColor: colors.lime,
    experimental_backgroundImage:
      'linear-gradient(180deg, rgba(212,255,58,0) 0%, rgba(212,255,58,0.10) 85%, rgba(212,255,58,0.55) 100%)',
  },
  tag: {
    position: 'absolute',
    left: 10,
    top: 10,
    right: 10,
    alignSelf: 'flex-start',
    flexDirection: 'row',
  },
  tagText: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: colors.black,
    fontFamily: fonts.label,
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 0.96,
  },
  bottom: { position: 'absolute', left: 12, right: 12, bottom: 12, gap: 6 },
  name: { fontFamily: fonts.heading, fontSize: 15, lineHeight: 18, color: colors.text },
  nameSmall: { fontSize: 13, lineHeight: 16 },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  sad: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 34, color: colors.textMuted },
  refundSmall: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  meta: { fontFamily: fonts.label, fontSize: 12, lineHeight: 14, color: colors.textMuted },
  refund: { flexDirection: 'row', alignItems: 'center', gap: 3 },
});
