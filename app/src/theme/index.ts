export { alertTone, colors } from './colors';
export { fontAssets, fonts } from './fonts';

/** Boşluk ölçeği (px). Tasarımdaki gap/padding değerleri. */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

/** Köşe yarıçapları. Kredi rozetleri 12 (tam yuvarlak değil). */
export const radius = {
  badge: 6,
  chip: 12,
  button: 14,
  row: 18,
  card: 20,
  sheet: 28,
  pill: 999,
} as const;

/** Sabit ölçüler (dokunma hedefi ≥ 44). */
export const size = {
  rowHeight: 54,
  buttonHeight: 48,
  tabBarHeight: 68,
  tabItem: 52,
  shutterButton: 70,
} as const;
