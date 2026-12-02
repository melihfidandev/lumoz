import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { colors, fonts } from '@/theme';

import { EffectImage } from './EffectImage';

type BeforeAfterProps = {
  beforePath: string | null;
  afterPath: string | null;
};

const KNOB = 40;

/**
 * 03: hazır örnek üzerinde önce/sonra karşılaştırması. Ortadaki tutamaç sürüklenir
 * ya da görsele dokunulan yere atlar. Solda ÖNCE, sağda SONRA.
 */
export function BeforeAfter({ beforePath, afterPath }: BeforeAfterProps) {
  const { t } = useTranslation();
  const [box, setBox] = useState({ width: 0, height: 0 });
  const split = useSharedValue(0.5);
  const width = useSharedValue(0);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    width.value = w;
    setBox({ width: w, height: h });
  };

  const move = (x: number) => {
    'worklet';
    // Tutamaç çerçeveden taşmasın: merkez en az yarım tutamaç kadar içeride.
    const w = width.value;
    if (w > KNOB) split.value = Math.min(w - KNOB / 2, Math.max(KNOB / 2, x)) / w;
  };
  const pan = Gesture.Pan()
    .minDistance(0)
    .activeOffsetX([-4, 4])
    .failOffsetY([-12, 12])
    .onBegin((e) => move(e.x))
    .onUpdate((e) => move(e.x));
  const tap = Gesture.Tap().onEnd((e) => move(e.x));

  const afterClip = useAnimatedStyle(() => ({ left: split.value * width.value }));
  const afterInner = useAnimatedStyle(() => ({ left: -split.value * width.value }));
  const divider = useAnimatedStyle(() => ({ left: split.value * width.value - 1 }));
  const knob = useAnimatedStyle(() => ({ left: split.value * width.value - KNOB / 2 }));

  return (
    <GestureDetector gesture={Gesture.Race(pan, tap)}>
      <View
        style={styles.frame}
        onLayout={onLayout}
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('effect.compare')}
      >
        <EffectImage path={beforePath} style={StyleSheet.absoluteFill} />
        <Animated.View style={[styles.afterClip, afterClip]}>
          <Animated.View style={[styles.afterInner, { width: box.width, height: box.height }, afterInner]}>
            <EffectImage path={afterPath} style={StyleSheet.absoluteFill} />
          </Animated.View>
        </Animated.View>

        <View style={[styles.tag, styles.sample]}>
          <View style={styles.dot} />
          <Text style={styles.tagText}>{upper(t('effect.sample'))}</Text>
        </View>
        <View style={[styles.tag, styles.before]}>
          <Text style={styles.tagText}>{upper(t('effect.before'))}</Text>
        </View>
        <View style={[styles.tag, styles.after]}>
          <Text style={[styles.tagText, { color: colors.textOnLime }]}>{upper(t('effect.after'))}</Text>
        </View>

        <Animated.View style={[styles.divider, divider]} />
        <Animated.View style={[styles.knob, knob]}>
          <Icon name="arrowsHorizontal" size={20} strokeWidth={2.2} color={colors.black} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  frame: {
    flex: 1,
    maxHeight: 400,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceMuted,
  },
  afterClip: { position: 'absolute', top: 0, bottom: 0, right: 0, overflow: 'hidden' },
  afterInner: { position: 'absolute', top: 0 },
  tag: {
    position: 'absolute',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(11,11,12,0.8)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sample: { left: 12, top: 12 },
  before: { left: 12, bottom: 12 },
  after: { right: 12, bottom: 12, backgroundColor: colors.lime },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.orange },
  tagText: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.3, color: colors.text },
  divider: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: colors.cream },
  knob: {
    position: 'absolute',
    top: '50%',
    marginTop: -KNOB / 2,
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
