import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { colors } from '@/theme';

type EditRulerProps = {
  value: number;
  /** −100 (merkezden dolar) ya da 0 (soldan dolar). Üst sınır hep 100. */
  min: -100 | 0;
  accessibilityLabel: string;
  onChange: (value: number) => void;
};

const TICKS = Array.from({ length: 21 }, (_, i) => i * 5);
const THUMB_W = 20;

/** 06e · Seçili ayarın cetvel kaydırıcısı (−100..+100 ya da 0..100). */
export function EditRuler({ value, min, accessibilityLabel, onChange }: EditRulerProps) {
  const [width, setWidth] = useState(0);
  const span = 100 - min;
  const percent = ((value - min) / span) * 100;
  const origin = ((0 - min) / span) * 100;

  const toValue = (x: number) => {
    if (width <= 0) return value;
    return Math.round(Math.min(100, Math.max(min, min + (x / width) * span)));
  };
  const change = (next: number) => {
    if (next === value) return;
    // Sıfırda ve uçlarda hafif tık.
    const crossedZero = (value < 0 && next >= 0) || (value > 0 && next <= 0);
    if (crossedZero || next === 0 || next === min || next === 100) Haptics.selectionAsync();
    onChange(crossedZero && Math.abs(next) <= 2 ? 0 : next);
  };

  // Değer ekran durumunda; olaylar JS tarafında işlenir (StrengthSlider ile aynı yaklaşım).
  const pan = Gesture.Pan()
    .runOnJS(true)
    .minDistance(0)
    .hitSlop({ top: 16, bottom: 16, left: 10, right: 10 })
    .onBegin((e) => change(toValue(e.x)))
    .onUpdate((e) => change(toValue(e.x)));

  const step = (delta: number) => onChange(Math.min(100, Math.max(min, value + delta)));

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min, max: 100, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 5 : -5)}
    >
      <GestureDetector gesture={pan}>
        <View style={styles.track} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
          {TICKS.map((tick) => {
            const major = tick % 25 === 0;
            return (
              <View
                key={tick}
                style={[
                  styles.tick,
                  major ? styles.major : styles.minor,
                  { left: `${tick}%`, backgroundColor: tick === origin ? colors.textMuted : '#4A4A50' },
                ]}
              />
            );
          })}
          <View
            style={[styles.fill, { left: `${Math.min(origin, percent)}%`, width: `${Math.abs(percent - origin)}%` }]}
          />
          <View style={[styles.thumb, { left: `${percent}%` }]} />
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 26 },
  tick: { position: 'absolute', width: 1 },
  major: { top: 2, height: 18 },
  minor: { top: 6, height: 10 },
  fill: { position: 'absolute', top: 8, height: 6, borderRadius: 3, backgroundColor: colors.lime },
  thumb: {
    position: 'absolute',
    top: 0,
    width: THUMB_W,
    height: 22,
    marginLeft: -THUMB_W / 2,
    borderRadius: 6,
    backgroundColor: colors.cream,
    boxShadow: `0 0 0 3px ${colors.black}`,
  },
});
