import type { Json } from './database.types';

/**
 * DB'deki çok dilli alanlardan (`{"en": "...", "tr": "..."}`) etkin dildeki metni seçer.
 * Çeviri yoksa İngilizceye, o da yoksa boş metne düşer.
 */
export function localized(value: Json | null, lang: string): string {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return '';
  const text = value[lang] ?? value.en;
  return typeof text === 'string' ? text : '';
}
