import type { TFunction } from 'i18next';

const pad = (n: number) => String(n).padStart(2, '0');

/** Yerel takvim günü anahtarı (galeri gün grupları). */
export function dayKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Eski fotoğraf makinesi tarih damgası: '26 11 07 */
export function dateStamp(iso: string): string {
  const d = new Date(iso);
  return `'${pad(d.getFullYear() % 100)} ${pad(d.getMonth() + 1)} ${pad(d.getDate())}`;
}

/** "07 Nov" / "07 Kas" (07c DATE kutusu). Dilden bağımsız olarak gün önce (tasarım). */
export function shortDate(iso: string, lang: string): string {
  const d = new Date(iso);
  return `${pad(d.getDate())} ${d.toLocaleDateString(lang, { month: 'short' }).replace('.', '')}`;
}

/**
 * Galeri gün başlığı: "Today · 07 Nov", "Yesterday · 06 Nov", "Wed · 04 Nov";
 * geçen yıllarda "04 Nov 2025". Büyük harfe çağıran çevirir.
 */
export function dayLabel(iso: string, t: TFunction, lang: string, now: number): string {
  const date = new Date(iso);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  const diffDays = Math.round((today.getTime() - day.getTime()) / 86_400_000);
  const dayMonth = shortDate(iso, lang);
  if (diffDays === 0) return `${t('time.today')} · ${dayMonth}`;
  if (diffDays === 1) return `${t('time.yesterday')} · ${dayMonth}`;
  if (date.getFullYear() !== today.getFullYear()) {
    return `${dayMonth} ${date.getFullYear()}`;
  }
  return `${date.toLocaleDateString(lang, { weekday: 'short' })} · ${dayMonth}`;
}
