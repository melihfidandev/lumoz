import {
  ClipOp,
  FilterMode,
  MipmapMode,
  type SkCanvas,
  type SkImage,
  Skia,
  type SkPaint,
  type SkRect,
  type SkRuntimeEffect,
  TileMode,
} from '@shopify/react-native-skia';

import { ADJUSTMENT_KEYS, type Adjustments } from './adjustments';

/**
 * Çekimin son hâlini çizen TEK hat: canlı önizleme (Edit, Sonuç, Detay) ve SAVE/paylaş
 * aynı fonksiyonu kullanır, böylece ekranda görülen ile kaydedilen birebir aynı olur.
 *
 * Koordinatlar sonuç görselinin piksel uzayındadır; vinyet ve gren boyuta göre ölçeklenir,
 * önizlemede de tam çözünürlükte de aynı görünür.
 */
const SKSL = `
uniform shader original;
uniform shader result;
uniform shader originalBlur;
uniform shader resultBlur;
uniform float2 size;
uniform float strength;
uniform float exposure;
uniform float contrast;
uniform float saturation;
uniform float warmth;
uniform float grain;
uniform float vignette;
uniform float fade;
uniform float glow;

const float3 LUMA = float3(0.2126, 0.7152, 0.0722);

float hash12(float2 p) {
  float3 p3 = fract(float3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise(float2 x) {
  float2 i = floor(x);
  float2 f = fract(x);
  float2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + float2(1.0, 0.0));
  float c = hash12(i + float2(0.0, 1.0));
  float d = hash12(i + float2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

half4 main(float2 p) {
  float3 c = mix(original.eval(p).rgb, result.eval(p).rgb, strength);

  // Pozlama: yaklaşık doğrusal ışıkta ±1.5 durak.
  if (exposure != 0.0) {
    c = sqrt(c * c * exp2(exposure * 1.5));
  }
  // Sıcaklık: kırmızı / mavi dengesi.
  c *= float3(1.0 + 0.16 * warmth, 1.0 + 0.03 * warmth, 1.0 - 0.16 * warmth);
  // Kontrast: orta griden.
  c = clamp((c - 0.5) * exp2(contrast * 0.85) + 0.5, 0.0, 1.0);
  // Doygunluk: -100 siyah-beyaz, +100 iki kat.
  c = clamp(mix(float3(dot(c, LUMA)), c, 1.0 + saturation), 0.0, 1.0);
  // Işıltı: bulanık kopyanın parlak bölgeleri ekran karışımıyla eklenir.
  if (glow > 0.0) {
    float3 b = mix(originalBlur.eval(p).rgb, resultBlur.eval(p).rgb, strength);
    float3 bloom = b * smoothstep(0.35, 0.95, dot(b, LUMA));
    c = 1.0 - (1.0 - c) * (1.0 - bloom * glow);
    c = mix(c, max(c, b), glow * 0.25);
  }
  // Soldurma: siyahlar kalkar, beyazlar hafif söner.
  c = mix(c, c * 0.78 + 0.14, fade);
  // Vinyet: köşeler kararır.
  float d = length(p / size - 0.5) * 1.41421;
  c *= 1.0 - vignette * 0.85 * smoothstep(0.35, 1.05, d);
  // Gren: tek renkli, orta tonlarda daha belirgin.
  if (grain > 0.0) {
    float cell = min(size.x, size.y) / 420.0;
    float n = valueNoise(p / cell) * 0.65 + valueNoise(p / (cell * 0.55) + 17.3) * 0.35 - 0.5;
    float w = 0.55 + 0.45 * (1.0 - abs(2.0 * dot(c, LUMA) - 1.0));
    c += n * grain * 0.6 * w;
  }
  return half4(half3(clamp(c, 0.0, 1.0)), 1.0);
}
`;

/** Önceden hazırlanmış görseller (bkz. sources.ts). Hepsi sonuç görselinin uzayında. */
export type EditSources = {
  width: number;
  height: number;
  original: SkImage;
  result: SkImage;
  /** Küçültülmüş + bulanık kopyalar (Işıltı için). */
  originalBlur: SkImage;
  resultBlur: SkImage;
};

export type EditParams = {
  /** 0–100: orijinal ile AI sonucunun karışımı. */
  strength: number;
  adjustments: Adjustments;
};

let effect: SkRuntimeEffect | null = null;

function editEffect(): SkRuntimeEffect {
  effect ??= Skia.RuntimeEffect.Make(SKSL);
  if (!effect) throw new Error('edit_shader_compile_failed');
  return effect;
}

function makePaint(sources: EditSources, { strength, adjustments }: EditParams): SkPaint {
  // Sıra SKSL'deki uniform sırasıyla aynı olmalı: size, strength, sonra ADJUSTMENT_KEYS.
  const uniforms = [
    sources.width,
    sources.height,
    strength / 100,
    ...ADJUSTMENT_KEYS.map((key) => (adjustments[key] ?? 0) / 100),
  ];
  const sharp = (image: SkImage) =>
    image.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.Linear);
  const blurScale = Skia.Matrix().scale(
    sources.width / sources.resultBlur.width(),
    sources.height / sources.resultBlur.height(),
  );
  const blurred = (image: SkImage) =>
    image.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None, blurScale);

  const paint = Skia.Paint();
  paint.setShader(
    editEffect().makeShaderWithChildren(uniforms, [
      sharp(sources.original),
      sharp(sources.result),
      blurred(sources.originalBlur),
      blurred(sources.resultBlur),
    ]),
  );
  return paint;
}

/** Çekimi `dest` alanını kaplayacak şekilde (ortalanıp kırpılarak) çizer. */
export function drawEdited(canvas: SkCanvas, sources: EditSources, params: EditParams, dest: SkRect): void {
  const scale = Math.max(dest.width / sources.width, dest.height / sources.height);
  canvas.save();
  canvas.clipRect(dest, ClipOp.Intersect, true);
  canvas.translate(
    dest.x + (dest.width - sources.width * scale) / 2,
    dest.y + (dest.height - sources.height * scale) / 2,
  );
  canvas.scale(scale, scale);
  canvas.drawRect(Skia.XYWHRect(0, 0, sources.width, sources.height), makePaint(sources, params));
  canvas.restore();
}
