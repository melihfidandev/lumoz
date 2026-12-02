import { Canvas, createPicture, Picture, Skia } from '@shopify/react-native-skia';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';

import { privateImage } from '@/data/generation';
import { type Adjustments, countChanges } from '@/lib/edit/adjustments';
import { drawEdited } from '@/lib/edit/shader';
import { editSourcesQuery } from '@/lib/edit/sources';

type ShotImageProps = {
  id: string;
  inputPath: string;
  outputPath: string | null;
  originalUrl: string | undefined;
  resultUrl: string | undefined;
  /** 0–100: orijinal ile AI sonucunun karışımı. */
  strength: number;
  adjustments: Adjustments;
  /** Edit ekranı: ayar olmasa da Skia ile çiz (sürüklerken katman açılıp kapanmasın). */
  live?: boolean;
  onResultSize?: (maxEdge: number) => void;
};

/**
 * Çekimin ekrandaki hâli. Altta hızlı açılan önbellekli görseller (orijinal + sonuç);
 * Edit ayarı varsa üstte, SAVE ile aynı Skia hattıyla çizilmiş son hâl.
 * Ebeveynini kaplar; dokunmaları ebeveyne bırakır.
 */
export function ShotImage({
  id,
  inputPath,
  outputPath,
  originalUrl,
  resultUrl,
  strength,
  adjustments,
  live = false,
  onResultSize,
}: ShotImageProps) {
  const needsSkia = live || countChanges(adjustments) > 0;
  const { data: sources } = useQuery({
    ...editSourcesQuery(id, originalUrl, resultUrl),
    enabled: needsSkia && !!originalUrl && !!resultUrl,
  });
  const [size, setSize] = useState({ width: 0, height: 0 });

  const picture = useMemo(() => {
    if (!sources || size.width === 0) return null;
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
      {originalUrl ? (
        <Image
          source={privateImage('originals', inputPath, originalUrl)}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
      ) : null}
      <Image
        source={privateImage('results', outputPath, resultUrl)}
        style={[StyleSheet.absoluteFill, { opacity: strength / 100 }]}
        contentFit="cover"
        transition={200}
        onLoad={onResultSize ? (e) => onResultSize(Math.max(e.source.width, e.source.height)) : undefined}
      />
      {needsSkia && picture ? (
        <Canvas style={StyleSheet.absoluteFill}>
          <Picture picture={picture} />
        </Canvas>
      ) : null}
    </View>
  );
}
