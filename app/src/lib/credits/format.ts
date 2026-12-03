import type { TFunction } from 'i18next';

const pad = (n: number) => String(n).padStart(2, '0');
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** "3D 06H" / "5H 12M" (dolum geri sayımı). Büyük harf; dil kısaltmaları çeviriden. */
export function refillCountdown(at: Date, t: TFunction, now: number): string {
  const left = Math.max(0, at.getTime() - now);
  const days = Math.floor(left / DAY);
  const hours = Math.floor((left % DAY) / HOUR);
  if (days > 0) return t('credits.countdownDays', { d: days, h: pad(hours) });
  const minutes = Math.floor((left % HOUR) / 60_000);
  return t('credits.countdownHours', { h: hours, m: pad(minutes) });
}

/** "+10" / "−10" (gerçek eksi işareti). */
export function signedAmount(amount: number): string {
  return amount > 0 ? `+${amount}` : `−${Math.abs(amount)}`;
}

/** HISTORY alt satırı: "Today · 14:32", "Yesterday · 21:05", "06 Nov · 18:40". */
export function historyTime(iso: string, t: TFunction, lang: string, now: number): string {
  const date = new Date(iso);
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  const diffDays = Math.round((today.getTime() - day.getTime()) / DAY);
  if (diffDays === 0) return `${t('credits.today')} · ${time}`;
  if (diffDays === 1) return `${t('credits.yesterday')} · ${time}`;
  const month = date.toLocaleDateString(lang, { month: 'short' }).replace('.', '');
  return `${pad(date.getDate())} ${month} · ${time}`;
}

/** "17 NOV" gibi gün + kısa ay (09e yenileme tarihi). Büyük harfe çağıran çevirir. */
export function shortDay(date: Date, lang: string): string {
  const month = date.toLocaleDateString(lang, { month: 'short' }).replace('.', '');
  return `${pad(date.getDate())} ${month}`;
}
