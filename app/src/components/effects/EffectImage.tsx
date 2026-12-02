import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, View, type ViewStyle } from 'react-native';

import { effectMediaUrl } from '@/data/effects';
import { colors } from '@/theme';

type EffectImageProps = {
  path: string | null;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

/** effect-media görseli; yüklenene kadar koyu zemin. Üstüne rozet/kalp çocuk olarak eklenir. */
export function EffectImage({ path, style, children }: EffectImageProps) {
  const uri = effectMediaUrl(path);
  return (
    <View style={[styles.frame, style]}>
      {uri ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={180}
          cachePolicy="memory-disk"
          accessibilityIgnoresInvertColors
        />
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: colors.surfaceMuted },
});
