import { Platform } from 'react-native';
import { type EdgeInsets, useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * iPhone'da üst güvenli alan (~62pt) Dynamic Island'ın altında ~14pt nefes payı içerir; tasarım
 * buna göre. Android'de güvenli alan sadece durum çubuğu (~28dp) ve kamera deliği bunun içinde,
 * pay yok: başlıklar kameraya yapışır. Android'de bu payı ekliyoruz (KARARLAR §Android).
 */
const ANDROID_TOP_GAP = 14;

/** Ekranların güvenli alanı: iOS'ta aynen, Android'de üstte +14dp. */
export function useScreenInsets(): EdgeInsets {
  const insets = useSafeAreaInsets();
  return Platform.OS === 'android' ? { ...insets, top: insets.top + ANDROID_TOP_GAP } : insets;
}
