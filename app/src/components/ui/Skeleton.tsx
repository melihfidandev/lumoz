import { useEffect } from 'react';
import { type DimensionValue, StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/theme';

type SkeletonProps = { width?: DimensionValue; height: DimensionValue; radius?: number };

/** Yüklenirken içerik yerine yavaşça nefes alan koyu blok. */
export function Skeleton({ width = '100%', height, radius = 16 }: SkeletonProps) {
  const opacity = useSharedValue(0.55);
  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 800 }), -1, true);
    return () => cancelAnimation(opacity);
  }, [opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[styles.base, { width, height, borderRadius: radius }, animated]} />;
}

const styles = StyleSheet.create({
  base: { backgroundColor: colors.surfaceMuted },
});
