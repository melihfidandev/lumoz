import type { TFunction } from 'i18next';

const DAY = 24 * 60 * 60 * 1000;

/**
 * "TODAY" / "YESTERDAY" / "3 DAYS AGO" / "2 WEEKS AGO".
 * Intl.PluralRules'a güvenmemek için tekil/çoğul anahtarını kendimiz seçiyoruz.
 */
export function relativeDays(iso: string, t: TFunction, now: number = Date.now()): string {
  const days = Math.max(0, Math.floor((now - new Date(iso).getTime()) / DAY));
  if (days === 0) return t('time.today');
  if (days === 1) return t('time.yesterday');
  if (days < 14) return t('time.daysAgo', { n: days });
  const weeks = Math.floor(days / 7);
  return t('time.weeksAgo', { n: weeks });
}
