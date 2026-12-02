import { create } from 'zustand';

export type DraftPhoto = {
  /** Önizleme için yerel ya da imzalı adres. */
  uri: string;
  width: number;
  height: number;
  /** Zaten yüklendiyse `originals` içindeki yol (aynı foto, başka görünüm / tekrar dene). */
  inputPath: string | null;
};

type DraftState = {
  photo: DraftPhoto | null;
  setPhoto: (photo: DraftPhoto | null) => void;
  markUploaded: (inputPath: string) => void;
};

/**
 * Çekim taslağı: seçilen/çekilen fotoğraf, efektler arasında korunur
 * ("SAME PHOTO, ANOTHER LOOK"). Kamera ve kütüphane buraya yazar, 04b buradan okur.
 */
export const useShootDraft = create<DraftState>((set) => ({
  photo: null,
  setPhoto: (photo) => set({ photo }),
  markUploaded: (inputPath) => set((s) => (s.photo ? { photo: { ...s.photo, inputPath } } : s)),
}));
