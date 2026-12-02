// SAHTE üretim sağlayıcısı (fal.ai bağlanana kadar).
// Gerçek bir AI modeli yerine fotoğrafa basit bir renk filtresi uygular; böylece
// tüm akış (kredi, işleniyor, galeri, sonuç, iade) gerçek veriyle denenebilir.
import { decode, Image } from 'https://deno.land/x/imagescript@1.3.0/mod.ts';

export type MockFilter = 'flash' | 'golden' | 'digicam';

export function isMockFilter(value: unknown): value is MockFilter {
  return value === 'flash' || value === 'golden' || value === 'digicam';
}

// Edge Function CPU sınırı (~2 sn) yüzünden sonuç en fazla bu kadar büyük üretilir.
const MAX_EDGE = 1024;

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export async function applyMockFilter(input: Uint8Array, filter: MockFilter): Promise<Uint8Array> {
  const decoded = await decode(input);
  if (!(decoded instanceof Image)) throw new Error('unsupported_image');
  const image = decoded;

  const scale = MAX_EDGE / Math.max(image.width, image.height);
  if (scale < 1) {
    image.resize(Math.round(image.width * scale), Math.round(image.height * scale));
  }

  const { width, height, bitmap } = image;
  const cx = width / 2;
  const cy = height * 0.42;
  const maxDist = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      let r = bitmap[i]!;
      let g = bitmap[i + 1]!;
      let b = bitmap[i + 2]!;
      const d = Math.hypot(x - cx, y - cy) / maxDist;

      if (filter === 'flash') {
        // Sert flaş: parlak, kontrastlı yüz, kararan kenarlar.
        const lift = 1.18;
        r = (r * lift - 128) * 1.35 + 128;
        g = (g * lift - 128) * 1.35 + 128;
        b = (b * lift * 1.03 - 128) * 1.35 + 128;
        const v = 1 - 0.8 * smoothstep(0.3, 1, d);
        r *= v;
        g *= v;
        b *= v;
      } else if (filter === 'golden') {
        // Altın saat: sıcak, yumuşak, gölgeler hafif açık.
        r = r * 1.1 + 18;
        g = g * 1.0 + 6;
        b = b * 0.78;
        r = (r - 128) * 0.92 + 128;
        g = (g - 128) * 0.92 + 128;
        b = (b - 128) * 0.92 + 128;
        const v = 1 - 0.35 * smoothstep(0.45, 1, d);
        r *= v;
        g *= v * 0.97;
        b *= v * 0.9;
      } else {
        // 2003 dijital kompakt: soğuk ton, düşük doygunluk, sert kontrast, gren.
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        r = lum + (r - lum) * 0.8;
        g = lum + (g - lum) * 0.8;
        b = lum + (b - lum) * 0.8;
        r = (r * 0.95 - 128) * 1.15 + 128;
        g = (g - 128) * 1.15 + 128;
        b = (b * 1.08 - 128) * 1.15 + 128;
        const noise = (Math.random() - 0.5) * 22;
        r += noise;
        g += noise;
        b += noise;
      }

      bitmap[i] = clamp(r);
      bitmap[i + 1] = clamp(g);
      bitmap[i + 2] = clamp(b);
    }
  }

  return await image.encodeJPEG(88);
}
