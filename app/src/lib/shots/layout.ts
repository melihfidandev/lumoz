import type { Shot } from '@/data/gallery';

import { dayKey } from './format';

/**
 * Galeri satırları (FlashList öğeleri). Tasarım 07: en yeni günün ilk 3 çekimi
 * "mozaik" (solda 220'lik büyük kart + sağda üst üste iki 105'lik), geri kalan her şey
 * 3 sütunlu 130'luk ızgara.
 */
export type GalleryRow =
  | { kind: 'day'; key: string; iso: string; first: boolean }
  | { kind: 'mosaic'; key: string; shots: Shot[] }
  | { kind: 'grid'; key: string; shots: Shot[] };

const chunk = <T>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, i * size + size));

export function buildGalleryRows(shots: Shot[]): GalleryRow[] {
  const days: { key: string; shots: Shot[] }[] = [];
  for (const shot of shots) {
    const key = dayKey(shot.created_at);
    const last = days.at(-1);
    if (last?.key === key) last.shots.push(shot);
    else days.push({ key, shots: [shot] });
  }

  const rows: GalleryRow[] = [];
  days.forEach((day, dayIndex) => {
    const firstShot = day.shots[0];
    if (!firstShot) return;
    rows.push({ kind: 'day', key: `day-${day.key}`, iso: firstShot.created_at, first: dayIndex === 0 });
    let rest = day.shots;
    if (dayIndex === 0) {
      rows.push({ kind: 'mosaic', key: `mosaic-${firstShot.id}`, shots: rest.slice(0, 3) });
      rest = rest.slice(3);
    }
    for (const group of chunk(rest, 3)) rows.push({ kind: 'grid', key: `grid-${group[0]?.id}`, shots: group });
  });
  return rows;
}
