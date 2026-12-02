import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { colors, fonts } from '@/theme';

type StrengthSliderProps = {
  value: number;
  onChange: (value: number) => void;
  /** Bırakınca (sunucuya yazmak için). */
  onCommit: (value: number) => void;
};

const TICKS = [0, 25, 50, 75, 100];
const THUMB = 20;

/** 06 · EFFECT %0–100 (orijinal ile AI sonucunun karışımı). */
export function StrengthSlider({ value, onChange, onCommit }: StrengthSliderProps) {
  const { t } = useTranslation();
  const [width, setWidth] = useState(0);

  const toValue = (x: number) => {
    if (width <= 0) return value;
    return Math.round(Math.min(100, Math.max(0, (x / width) * 100)));
  };
  const change = (next: number) => {
    if (next !== value && (next === 0 || next === 100 || next % 25 === 0)) Haptics.selectionAsync();
    onChange(next);
  };

  // Değer React durumunda; olaylar JS tarafında işlenir (60 güncelleme/sn yeterli).
  const pan = Gesture.Pan()
    .runOnJS(true)
    .minDistance(0)
    .hitSlop({ top: 18, bottom: 18, left: 10, right: 10 })
    .onBegin((e) => change(toValue(e.x)))
    .onUpdate((e) => change(toValue(e.x)))
    .onFinalize((e) => onCommit(toValue(e.x)));

  const step = (delta: number) => {
    const next = Math.min(100, Math.max(0, value + delta));
    onChange(next);
    onCommit(next);
  };

  return (
    <View
      style={styles.root}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={t('result.strength')}
      accessibilityValue={{ min: 0, max: 100, now: value, text: `${value}%` }}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 10 : -10)}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
    >
      <Text style={styles.label}>{upper(t('result.effect'))}</Text>
      <GestureDetector gesture={pan}>
        <View style={styles.track} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
          <View style={styles.rail} />
          <View style={[styles.fill, { width: `${value}%` }]} />
          {TICKS.map((tick) => (
            <View key={tick} style={[styles.tick, tick === 100 ? { right: 0 } : { left: `${tick}%` }]} />
          ))}
          <View style={[styles.thumb, { left: `${value}%` }]} />
        </View>
      </GestureDetector>
      <Text style={styles.value}>{value}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    height: 58,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14,
  },
  label: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56, color: colors.textMuted },
  track: { flex: 1, height: 22 },
  rail: { position: 'absolute', left: 0, right: 0, top: 9, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong },
  fill: { position: 'absolute', left: 0, top: 9, height: 4, borderRadius: 2, backgroundColor: colors.lime },
  tick: { position: 'absolute', top: 18, width: 1, height: 4, backgroundColor: '#4A4A50' },
  thumb: {
    position: 'absolute',
    top: 1,
    width: THUMB,
    height: THUMB,
    marginLeft: -THUMB / 2,
    borderRadius: 6,
    backgroundColor: colors.cream,
    boxShadow: `0 0 0 3px ${colors.surface}`,
  },
  value: { width: 40, textAlign: 'right', fontFamily: fonts.label, fontSize: 16, lineHeight: 19, color: colors.lime },
});
