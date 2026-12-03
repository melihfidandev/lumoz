import * as Haptics from 'expo-haptics';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { upper, upperName } from '@/i18n';
import { colors, fonts } from '@/theme';

const DATE_ORANGE = '#FF8A4C';

/** Tasarım ölçüsündeki çizimi kendisine ayrılan alana sığdırır (küçük ekranlarda küçülür, büyümez). */
function FitBox({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  const [scale, setScale] = useState(1);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    setScale(Math.min(1, w / width, h / height));
  };
  return (
    <View style={styles.fit} onLayout={onLayout}>
      <View style={{ width, height, transform: [{ scale }], transformOrigin: 'top' }}>{children}</View>
    </View>
  );
}

/** Basit insan silüeti (fotoğraf yer tutucusu). */
function Silhouette({ height, fill }: { height: number; fill: string }) {
  return (
    <Svg
      width="100%"
      height={height}
      viewBox="0 0 100 120"
      preserveAspectRatio="xMidYMax meet"
      style={styles.silhouette}
    >
      <Circle cx={50} cy={48} r={19} fill={fill} />
      <Path d="M14 120c0-24 16-40 36-40s36 16 36 40z" fill={fill} />
    </Svg>
  );
}

/** Fotoğraf makinesi tarih damgası: bugün, "'26 12 03". */
function stamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `'${pad(date.getFullYear() % 100)} ${pad(date.getMonth() + 1)} ${pad(date.getDate())}`;
}

/** 01 · Önce / sonra kartları. */
export function BeforeAfterArt() {
  const { t } = useTranslation();
  const [today] = useState(() => stamp(new Date()));
  return (
    <FitBox width={342} height={410}>
      <View
        style={styles.canvas}
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('onboarding.artBeforeAfter')}
      >
        <View style={[styles.card, styles.before]}>
          <View style={[styles.photo, styles.beforePhoto]}>
            <Silhouette height={170} fill="rgba(0,0,0,0.3)" />
          </View>
          <Text style={[styles.cardLabel, styles.beforeLabel]}>{upper(t('onboarding.before'))}</Text>
        </View>
        <View style={[styles.card, styles.after]}>
          <View style={[styles.photo, styles.afterPhoto]}>
            <Silhouette height={190} fill="rgba(40,14,0,0.35)" />
            <Text style={styles.date}>{today}</Text>
            <View style={[styles.corner, styles.cornerLeft]} />
            <View style={[styles.corner, styles.cornerRight]} />
          </View>
          <Text style={[styles.cardLabel, styles.afterLabel]}>{upper(t('onboarding.after'))}</Text>
        </View>
        <View style={styles.bolt}>
          <Icon name="bolt" size={24} strokeWidth={2} color={colors.black} />
        </View>
      </View>
    </FitBox>
  );
}

const LOOKS = [
  { key: 'pocketFlash', bg: 'radial-gradient(circle at 50% 36%, #FAF8F2 0%, #9C9A95 30%, #141414 72%)' },
  { key: 'goldenHour', bg: 'radial-gradient(circle at 62% 30%, #FFDCA6 0%, #E8833A 42%, #3A1A0B 100%)' },
  { key: 'redRoom', bg: 'radial-gradient(circle at 40% 36%, #FF8576 0%, #B3122E 46%, #2A0509 100%)' },
  { key: 'digicam', bg: 'linear-gradient(160deg, #9FB8C9 0%, #5D7385 50%, #22303B 100%)' },
] as const;

/** 01b · 2x2 görünüm ızgarası. Dokununca seçim değişir (sadece süs, ekran okuyucuya tek görsel). */
export function LookGridArt() {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(1);
  return (
    <View style={styles.grid} accessible accessibilityRole="image" accessibilityLabel={t('onboarding.artLooks')}>
      {LOOKS.map((look, i) => (
        <Pressable
          key={look.key}
          accessible={false}
          onPress={() => {
            Haptics.selectionAsync();
            setSelected(i);
          }}
          style={[styles.tile, { experimental_backgroundImage: look.bg }]}
        >
          {selected === i ? (
            <>
              <View style={styles.tileOutline} />
              <View style={styles.tileCheck}>
                <Icon name="tickBold" size={14} strokeWidth={3} color={colors.black} />
              </View>
            </>
          ) : null}
          <Text style={styles.tileLabel}>{upperName(t(`onboarding.looks.${look.key}`))}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fit: { flex: 1, alignItems: 'center', overflow: 'visible' },
  canvas: { flex: 1 },
  card: {
    position: 'absolute',
    padding: 8,
    gap: 8,
    borderRadius: 14,
  },
  before: {
    left: 8,
    top: 30,
    width: 190,
    height: 260,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    transform: [{ rotate: '-7deg' }],
  },
  after: {
    right: 4,
    top: 90,
    width: 210,
    height: 290,
    backgroundColor: colors.lime,
    transform: [{ rotate: '5deg' }],
    boxShadow: '0 20px 50px rgba(0,0,0,0.7)',
  },
  photo: { flex: 1, borderRadius: 8, overflow: 'hidden' },
  beforePhoto: { experimental_backgroundImage: 'linear-gradient(160deg, #5E5E62 0%, #2E2E32 100%)' },
  afterPhoto: {
    experimental_backgroundImage: 'radial-gradient(circle at 62% 28%, #FFDCA6 0%, #E8833A 42%, #3A1A0B 100%)',
  },
  silhouette: { position: 'absolute', left: 0, bottom: 0 },
  cardLabel: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.3 },
  beforeLabel: { color: colors.textMuted },
  afterLabel: { color: colors.textOnLime },
  date: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    fontFamily: fonts.label,
    fontSize: 14,
    lineHeight: 16,
    color: DATE_ORANGE,
  },
  corner: { position: 'absolute', top: 8, width: 14, height: 14, borderColor: colors.cream, borderTopWidth: 2 },
  cornerLeft: { left: 8, borderLeftWidth: 2 },
  cornerRight: { right: 8, borderRightWidth: 2 },
  bolt: {
    position: 'absolute',
    left: 150,
    top: 250,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexGrow: 1, flexBasis: '45%', height: 150, borderRadius: 14, overflow: 'hidden' },
  tileOutline: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 14,
    borderWidth: 3,
    borderColor: colors.lime,
  },
  tileCheck: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: 'rgba(11,11,12,0.82)',
    fontFamily: fonts.label,
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 0.96,
    color: colors.text,
  },
});
