import { ImageFormat, type SkImage, Skia } from '@shopify/react-native-skia';
import { File, Paths } from 'expo-file-system';

async function loadImage(uri: string): Promise<SkImage> {
  const data = await Skia.Data.fromURI(uri);
  const image = Skia.Image.MakeImageFromEncoded(data);
  if (!image) throw new Error('image_decode_failed');
  return image;
}

/**
 * Sonucun son hâlini dosyaya yazar: orijinal fotoğrafın üstüne AI sonucu `strength` (0–100)
 * opaklıkla çizilir. SAVE ve paylaş bunu kullanır. Faz 4'te Edit ayarları da bu hatta eklenecek.
 */
export async function composeShot(params: {
  id: string;
  originalUri: string;
  resultUri: string;
  strength: number;
}): Promise<string> {
  const [original, result] = await Promise.all([loadImage(params.originalUri), loadImage(params.resultUri)]);
  const width = result.width();
  const height = result.height();
  const surface = Skia.Surface.Make(width, height);
  if (!surface) throw new Error('surface_failed');
  const canvas = surface.getCanvas();
  const dest = Skia.XYWHRect(0, 0, width, height);

  // Orijinal, sonucun boyutuna ortalanıp kırpılarak yerleşir (aynı oran beklenir).
  const scale = Math.max(width / original.width(), height / original.height());
  const srcW = width / scale;
  const srcH = height / scale;
  const src = Skia.XYWHRect((original.width() - srcW) / 2, (original.height() - srcH) / 2, srcW, srcH);
  canvas.drawImageRect(original, src, dest, Skia.Paint());

  const paint = Skia.Paint();
  paint.setAlphaf(Math.min(1, Math.max(0, params.strength / 100)));
  canvas.drawImageRect(result, Skia.XYWHRect(0, 0, width, height), dest, paint);
  surface.flush();

  const bytes = surface.makeImageSnapshot().encodeToBytes(ImageFormat.JPEG, 92);
  const file = new File(Paths.cache, `lumoz-${params.id}-${params.strength}.jpg`);
  if (file.exists) file.delete();
  await file.write(bytes);
  return file.uri;
}
