import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { EditedCanvas } from '@/components/edit/EditedCanvas';
import { privateImage } from '@/data/generation';
import { type Adjustments, countChanges } from '@/lib/edit/adjustments';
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
 * AI çekiminin ekrandaki hâli. Altta hızlı açılan önbellekli görseller (orijinal + sonuç);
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

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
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
      {needsSkia && sources ? <EditedCanvas sources={sources} strength={strength} adjustments={adjustments} /> : null}
    </View>
  );
}
