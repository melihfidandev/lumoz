import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { supabase } from '../supabase';

/** Sunucuya giden en uzun kenar. Modeller ~2K ile çalışıyor; daha büyüğü sadece yükleme süresi. */
const MAX_EDGE = 2048;

function newObjectName(): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}-${random}`;
}

/**
 * Fotoğrafı küçültür (JPEG %90; EXIF/konum bilgisi yeniden kodlamayla düşer) ve
 * `originals/{userId}/` altına yükler. Dönen yol `generate`'e verilir.
 */
export async function uploadOriginal(userId: string, photo: { uri: string; width: number; height: number }) {
  const longest = Math.max(photo.width, photo.height);
  const context = ImageManipulator.manipulate(photo.uri);
  if (longest > MAX_EDGE) {
    context.resize(photo.width >= photo.height ? { width: MAX_EDGE } : { height: MAX_EDGE });
  }
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.9 });

  const path = `${userId}/${newObjectName()}.jpg`;
  const bytes = await new File(saved.uri).arrayBuffer();
  const { error } = await supabase.storage.from('originals').upload(path, bytes, {
    contentType: 'image/jpeg',
    upsert: false,
  });
  if (error) throw error;
  return path;
}
