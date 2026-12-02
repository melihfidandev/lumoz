import {
  FilterMode,
  ImageFormat,
  MipmapMode,
  type SkCanvas,
  type SkImage,
  Skia,
  TileMode,
} from '@shopify/react-native-skia';
import { queryOptions } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { queryKeys } from '@/data/keys';

import { drawEdited, type EditParams, type EditSources } from './shader';

/** Işıltı için bulanık kopyalar bu oranda küçültülür (bulanıklık zaten ayrıntıyı siler). */
const BLUR_DOWNSCALE = 4;
/** Işıltı yarıçapı: kısa kenarın %2.5'i. */
const BLUR_SIGMA_RATIO = 0.025;
/** Hızlı düzenlemede (AI'sız) kaydedilen en uzun kenar. */
const LOCAL_MAX_EDGE = 4096;

async function loadImage(uri: string): Promise<SkImage> {
  const data = await Skia.Data.fromURI(uri);
  const image = Skia.Image.MakeImageFromEncoded(data);
  if (!image) throw new Error('image_decode_failed');
  return image;
}

function renderToImage(width: number, height: number, draw: (canvas: SkCanvas) => void): SkImage {
  const surface = Skia.Surface.Make(width, height);
  if (!surface) throw new Error('surface_failed');
  draw(surface.getCanvas());
  surface.flush();
  return surface.makeImageSnapshot();
}

/** `image`'ı `width`×`height` alanına ortalayıp kırparak çizer. */
function drawCover(canvas: SkCanvas, image: SkImage, width: number, height: number, blurSigma = 0) {
  const scale = Math.max(width / image.width(), height / image.height());
  const srcW = width / scale;
  const srcH = height / scale;
  const src = Skia.XYWHRect((image.width() - srcW) / 2, (image.height() - srcH) / 2, srcW, srcH);
  const paint = Skia.Paint();
  if (blurSigma > 0) paint.setImageFilter(Skia.ImageFilter.MakeBlur(blurSigma, blurSigma, TileMode.Clamp, null));
  canvas.drawImageRectOptions(
    image,
    src,
    Skia.XYWHRect(0, 0, width, height),
    FilterMode.Linear,
    MipmapMode.Linear,
    paint,
  );
}

/**
 * İki görseli indirir ve çizime hazırlar: orijinal sonucun boyutuna hizalanır, ikisinin
 * küçük bulanık kopyaları çıkarılır. Çekim başına bir kez yapılır (önbellekte tutulur).
 */
export async function loadEditSources(originalUri: string, resultUri: string): Promise<EditSources> {
  const [originalRaw, result] = await Promise.all([loadImage(originalUri), loadImage(resultUri)]);
  const width = result.width();
  const height = result.height();
  const original = renderToImage(width, height, (canvas) => drawCover(canvas, originalRaw, width, height));

  return { width, height, original, result, originalBlur: makeBlur(original), resultBlur: makeBlur(result) };
}

/** Işıltı için küçük, bulanık kopya. */
function makeBlur(image: SkImage): SkImage {
  const smallW = Math.ceil(image.width() / BLUR_DOWNSCALE);
  const smallH = Math.ceil(image.height() / BLUR_DOWNSCALE);
  const sigma = Math.min(smallW, smallH) * BLUR_SIGMA_RATIO;
  return renderToImage(smallW, smallH, (canvas) => drawCover(canvas, image, smallW, smallH, sigma));
}

/**
 * Hızlı düzenleme (AI'sız): telefondaki fotoğraf hem "orijinal" hem "sonuç" olur.
 * Önce yeniden kodlanır: EXIF yönü görsele işlenir, çok büyükse küçültülür.
 */
async function loadLocalEditSources(uri: string, width: number, height: number): Promise<EditSources> {
  const context = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > LOCAL_MAX_EDGE) {
    context.resize(width >= height ? { width: LOCAL_MAX_EDGE } : { height: LOCAL_MAX_EDGE });
  }
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 1 });
  const image = await loadImage(saved.uri);
  const blur = makeBlur(image);
  return {
    width: image.width(),
    height: image.height(),
    original: image,
    result: image,
    originalBlur: blur,
    resultBlur: blur,
  };
}

/**
 * Önizleme ve dışa aktarma aynı hazırlığı paylaşır. Görseller büyük olduğu için ekran
 * kapanınca kısa sürede bellekten atılır.
 */
export const editSourcesQuery = (id: string, originalUrl: string | undefined, resultUrl: string | undefined) =>
  queryOptions({
    queryKey: queryKeys.editSources(id),
    enabled: !!originalUrl && !!resultUrl,
    staleTime: Infinity,
    gcTime: 60_000,
    structuralSharing: false,
    queryFn: () => {
      if (!originalUrl || !resultUrl) throw new Error('not_ready');
      return loadEditSources(originalUrl, resultUrl);
    },
  });

/** Hızlı düzenleme: ekran kapanınca hemen bellekten atılır (büyük olabilir). */
export const localEditSourcesQuery = (uri: string, width: number, height: number) =>
  queryOptions({
    queryKey: queryKeys.localEditSources(uri),
    staleTime: Infinity,
    gcTime: 0,
    structuralSharing: false,
    queryFn: () => loadLocalEditSources(uri, width, height),
  });

/** Son hâli tam çözünürlükte JPEG dosyasına yazar (SAVE / paylaş). */
export async function exportEdited(id: string, sources: EditSources, params: EditParams): Promise<string> {
  const { width, height } = sources;
  const surface = Skia.Surface.MakeOffscreen(width, height) ?? Skia.Surface.Make(width, height);
  if (!surface) throw new Error('surface_failed');
  drawEdited(surface.getCanvas(), sources, params, Skia.XYWHRect(0, 0, width, height));
  surface.flush();
  const bytes = surface.makeImageSnapshot().encodeToBytes(ImageFormat.JPEG, 92);
  const file = new File(Paths.cache, `lumoz-${id}.jpg`);
  if (file.exists) file.delete();
  await file.write(bytes);
  return file.uri;
}
