import { Canvas, createPicture, Picture, Skia } from '@shopify/react-native-skia';
import { useMemo, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';

import { drawEdited, type EditParams, type EditSources } from '@/lib/edit/shader';

/**
 * Çekimin son hâli, SAVE ile aynı Skia hattıyla (bkz. shader.ts). Ebeveynini kaplar,
 * fotoğrafı ortalayıp kırpar; dokunmaları ebeveyne bırakır.
 */
export function EditedCanvas({ sources, strength, adjustments }: { sources: EditSources } & EditParams) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const picture = useMemo(() => {
    if (size.width === 0) return null;
    const rect = Skia.XYWHRect(0, 0, size.width, size.height);
    return createPicture((canvas) => drawEdited(canvas, sources, { strength, adjustments }, rect), rect);
  }, [sources, size, strength, adjustments]);

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      onLayout={(e: LayoutChangeEvent) => {
        const { width, height } = e.nativeEvent.layout;
        setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
      }}
    >
      {picture ? (
        <Canvas style={StyleSheet.absoluteFill}>
          <Picture picture={picture} />
        </Canvas>
      ) : null}
    </View>
  );
}
