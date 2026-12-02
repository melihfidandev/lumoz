/**
 * Lumoz renk paleti. Tasarım canvas'ındaki değerlerle birebir aynı.
 * Ekranlarda asla doğrudan hex yazma; buradan al.
 */
export const colors = {
  // Ana
  lime: '#D4FF3A',
  limeSoft: '#ECFF9E',
  black: '#0B0B0C',
  cream: '#F5F5F0',
  orange: '#FF6B2C',

  // Yüzeyler (koyu zemin üstünde katmanlar)
  surface: '#161618',
  surfaceRaised: '#1A1A1D',
  surfaceMuted: '#1F1F22',
  border: '#222225',
  borderStrong: '#2A2A2E',

  // Metin
  text: '#F5F5F0',
  textSecondary: '#C9C9C4',
  textMuted: '#9A9AA0',
  textOnLime: '#0B0B0C',
} as const;

/** Uyarı paneli ikon renk kuralı (KARARLAR.md › Tasarım kuralları). */
export const alertTone = {
  positive: colors.lime,
  destructive: colors.orange,
  neutral: colors.textMuted,
} as const;
