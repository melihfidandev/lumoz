import type { Json } from '@/lib/database.types';

/**
 * 06e Edit ayarları. Veritabanında `generations.adjustments` içinde sadece sıfır olmayanlar
 * tam sayı olarak saklanır (non-destructive "tarif"): {"exposure": 10, "grain": 30}.
 */
export const ADJUSTMENT_KEYS = [
  'exposure',
  'contrast',
  'saturation',
  'warmth',
  'grain',
  'vignette',
  'fade',
  'glow',
] as const;

export type AdjustmentKey = (typeof ADJUSTMENT_KEYS)[number];
export type Adjustments = Partial<Record<AdjustmentKey, number>>;

/** −100..+100 ayarlar (merkezden dolar); diğerleri 0..100. */
const BIPOLAR: ReadonlySet<AdjustmentKey> = new Set(['exposure', 'contrast', 'saturation', 'warmth']);

export const isBipolar = (key: AdjustmentKey) => BIPOLAR.has(key);

export const adjustmentMin = (key: AdjustmentKey) => (isBipolar(key) ? -100 : 0);

export function clampAdjustment(key: AdjustmentKey, value: number): number {
  return Math.round(Math.min(100, Math.max(adjustmentMin(key), value)));
}

export function parseAdjustments(value: Json | undefined): Adjustments {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out: Adjustments = {};
  for (const key of ADJUSTMENT_KEYS) {
    const raw = value[key];
    if (typeof raw !== 'number' || !Number.isFinite(raw)) continue;
    const clamped = clampAdjustment(key, raw);
    if (clamped !== 0) out[key] = clamped;
  }
  return out;
}

/** Yeni tarif; sıfırlanan ayar listeden çıkar. */
export function withAdjustment(adjustments: Adjustments, key: AdjustmentKey, value: number): Adjustments {
  const next = { ...adjustments };
  const clamped = clampAdjustment(key, value);
  if (clamped === 0) delete next[key];
  else next[key] = clamped;
  return next;
}

export const countChanges = (adjustments: Adjustments) => ADJUSTMENT_KEYS.filter((k) => adjustments[k]).length;

/** Karşılaştırma ve önbellek anahtarı için sabit sıralı imza. */
export const adjustmentsSignature = (adjustments: Adjustments) =>
  ADJUSTMENT_KEYS.map((k) => adjustments[k] ?? 0).join(',');

export const sameAdjustments = (a: Adjustments, b: Adjustments) => adjustmentsSignature(a) === adjustmentsSignature(b);

/** Ekranda: ±100 ayarlarda işaretli ("+18", "-20"), diğerlerinde düz ("30"). */
export function formatAdjustment(key: AdjustmentKey, value: number): string {
  return isBipolar(key) && value > 0 ? `+${value}` : `${value}`;
}
