import * as ImagePicker from 'expo-image-picker';

import type { DraftPhoto } from './draft';

/**
 * Kütüphaneden tek fotoğraf. iOS'ta sistem seçicisi izin istemez (sadece seçileni verir).
 * Vazgeçilirse null.
 */
export async function pickFromLibrary(): Promise<DraftPhoto | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 1,
    allowsEditing: false,
    exif: false,
  });
  const asset = result.canceled ? undefined : result.assets.at(0);
  if (!asset) return null;
  return { uri: asset.uri, width: asset.width, height: asset.height, inputPath: null };
}
