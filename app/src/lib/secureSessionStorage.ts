import type { SupportedStorage } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

/**
 * Supabase oturumunu Keychain'de (expo-secure-store) saklar.
 *
 * Neden Keychain: iOS'ta uygulama silinip yeniden yüklense de Keychain kaydı kalır,
 * böylece anonim hesap (ve kredileri) kaybolmaz.
 *
 * Neden parçalı: bazı iOS sürümleri ~2048 bayttan büyük değerleri reddediyor. Anonim oturum
 * ~1.1 KB, ama Apple/Google bağlanınca kullanıcı bilgisi büyüyor. Değer parçalara bölünür.
 *
 * Neden iki yuva (a/b): yeni oturum önce boştaki yuvaya yazılır, sonra tek bir "işaretçi"
 * kaydı değiştirilir. Yazma yarıda kesilirse işaretçi hâlâ eski, sağlam oturumu gösterir;
 * yarım yazılmış bir oturum yüzünden hesap kaybolmaz.
 */

const CHUNK_SIZE = 1800; // oturum JSON'u ASCII: karakter = bayt
type Slot = 'a' | 'b';

// Telefon kilitliyken de (ilk kilit açılışından sonra) arka planda token yenilenebilsin.
const options: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
};

type Pointer = { slot: Slot; count: number };

const pointerKey = (key: string) => `${key}.ptr`;
const chunkKey = (key: string, slot: Slot, index: number) => `${key}.${slot}.${index}`;

async function readPointer(key: string): Promise<Pointer | null> {
  const raw = await SecureStore.getItemAsync(pointerKey(key), options);
  if (raw === null) return null;
  const [slot, count] = raw.split(':');
  const parsedCount = Number(count);
  if ((slot !== 'a' && slot !== 'b') || !Number.isInteger(parsedCount) || parsedCount < 1) {
    return null;
  }
  return { slot, count: parsedCount };
}

async function deleteChunks(key: string, slot: Slot, count: number): Promise<void> {
  await Promise.all(
    Array.from({ length: count }, (_, i) => SecureStore.deleteItemAsync(chunkKey(key, slot, i), options)),
  );
}

export const secureSessionStorage: SupportedStorage = {
  async getItem(key) {
    const pointer = await readPointer(key);
    if (pointer === null) return null;

    const parts = await Promise.all(
      Array.from({ length: pointer.count }, (_, i) =>
        SecureStore.getItemAsync(chunkKey(key, pointer.slot, i), options),
      ),
    );
    if (parts.some((part) => part === null)) return null;
    return parts.join('');
  },

  async setItem(key, value) {
    const current = await readPointer(key);
    const slot: Slot = current?.slot === 'a' ? 'b' : 'a';

    const chunks: string[] = [];
    for (let i = 0; i < value.length; i += CHUNK_SIZE) {
      chunks.push(value.slice(i, i + CHUNK_SIZE));
    }

    await Promise.all(
      chunks.map((chunk, i) => SecureStore.setItemAsync(chunkKey(key, slot, i), chunk, options)),
    );
    await SecureStore.setItemAsync(pointerKey(key), `${slot}:${chunks.length}`, options);

    if (current !== null) await deleteChunks(key, current.slot, current.count);
  },

  async removeItem(key) {
    const current = await readPointer(key);
    await SecureStore.deleteItemAsync(pointerKey(key), options);
    if (current !== null) await deleteChunks(key, current.slot, current.count);
  },
};
