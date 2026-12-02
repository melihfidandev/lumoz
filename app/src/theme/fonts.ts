import { DynaPuff_700Bold } from '@expo-google-fonts/dynapuff';
import { Parkinsans_400Regular, Parkinsans_500Medium, Parkinsans_600SemiBold } from '@expo-google-fonts/parkinsans';
import { Tektur_500Medium, Tektur_600SemiBold, Tektur_700Bold } from '@expo-google-fonts/tektur';
import { Tiny5_400Regular } from '@expo-google-fonts/tiny5';

/** useFonts'a verilen harita. Anahtarlar = fontFamily adları. */
export const fontAssets = {
  DynaPuff_700Bold,
  Tektur_500Medium,
  Tektur_600SemiBold,
  Tektur_700Bold,
  Parkinsans_400Regular,
  Parkinsans_500Medium,
  Parkinsans_600SemiBold,
  Tiny5_400Regular,
};

/**
 * Logo: DynaPuff · Başlık: Tektur · Metin: Parkinsans · Etiket: Tiny5
 * React Native'de fontWeight yerine her ağırlık ayrı aile adıyla seçilir.
 */
export const fonts = {
  logo: 'DynaPuff_700Bold',
  headingMedium: 'Tektur_500Medium',
  headingSemiBold: 'Tektur_600SemiBold',
  heading: 'Tektur_700Bold',
  body: 'Parkinsans_400Regular',
  bodyMedium: 'Parkinsans_500Medium',
  bodySemiBold: 'Parkinsans_600SemiBold',
  label: 'Tiny5_400Regular',
} as const;
