import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { storage, StorageKeys } from '@/lib/storage';

import deJson from './locales/de.json';
import en from './locales/en.json';
import esJson from './locales/es.json';
import trJson from './locales/tr.json';

/** en.json ana kaynak; diğer dillerde eksik anahtar olursa tip hatası verir. */
const tr: typeof en = trJson;
const es: typeof en = esJson;
const de: typeof en = deJson;

const i18n = createInstance();

/**
 * Desteklenen diller. Yeni dil = locales/<kod>.json + native/<kod>.json + app.json + buraya bir
 * satır + effects metinleri (veritabanı her dili zorunlu tutar).
 */
export const languages = {
  en: { label: 'English', resources: en },
  tr: { label: 'Türkçe', resources: tr },
  es: { label: 'Español', resources: es },
  de: { label: 'Deutsch', resources: de },
} as const;

export type Language = keyof typeof languages;
const fallback: Language = 'en';

function isLanguage(code: string | null | undefined): code is Language {
  return !!code && code in languages;
}

/** Kullanıcının Profil › Language seçimi. `null` = telefonun dilini izliyor. */
export function savedLanguage(): Language | null {
  const saved = storage.getString(StorageKeys.language);
  return isLanguage(saved) ? saved : null;
}

/** Önce kullanıcının seçimi, yoksa telefonun dili, o da yoksa İngilizce. */
function detectLanguage(): Language {
  const device = getLocales().at(0)?.languageCode;
  return savedLanguage() ?? (isLanguage(device) ? device : fallback);
}

/** Şu an etkin dil. */
export function currentLanguage(): Language {
  return isLanguage(i18n.language) ? i18n.language : fallback;
}

i18n.use(initReactI18next).init({
  resources: Object.fromEntries(Object.entries(languages).map(([code, l]) => [code, { translation: l.resources }])),
  lng: detectLanguage(),
  fallbackLng: fallback,
  interpolation: { escapeValue: false },
  returnNull: false,
});

/** Profil › Language. `null` = telefonun diline geri dön. */
export function setLanguage(code: Language | null) {
  if (code) storage.set(StorageKeys.language, code);
  else storage.remove(StorageKeys.language);
  i18n.changeLanguage(code ?? detectLanguage());
}

/**
 * Dile duyarlı BÜYÜK HARF. Tiny5 etiketlerinde her zaman bunu kullan.
 * Düz toUpperCase() Türkçede "i" → "I" yapar; doğrusu "İ".
 */
export function upper(text: string, lang: string = i18n.language) {
  return text.toLocaleUpperCase(lang);
}

/**
 * Görünüm (efekt) adları marka adıdır ve her dilde aynı yazılır ("2003 Digicam"): Türkçe
 * kuralıyla "DİGİCAM" olmasın diye İngilizce büyük harf.
 */
export function upperName(name: string) {
  return name.toLocaleUpperCase('en');
}

export default i18n;
