import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors } from '@/theme';

const TRAVEL = 18;

/**
 * Tasarımdaki anahtar: 46x28, açıkken lime zemin + siyah düğme (sistem Switch'i değil).
 * Sadece görünüm: dokunuşu ve erişilebilirliği satır taşır (ListRow `checked`).
 */
export function Switch({ value }: { value: boolean }) {
  const progress = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    progress.set(withTiming(value ? 1 : 0, { duration: 180 }));
  }, [value, progress]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [colors.borderStrong, colors.lime]),
  }));
  const knob = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.value * TRAVEL }],
    backgroundColor: interpolateColor(progress.value, [0, 1], [colors.textMuted, colors.black]),
  }));

  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.knob, knob]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: 46, height: 28, borderRadius: 14, padding: 3 },
  knob: { width: 22, height: 22, borderRadius: 11 },
});
