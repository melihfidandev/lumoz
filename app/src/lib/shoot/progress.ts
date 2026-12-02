import { useEffect, useState } from 'react';

/** Bitmeden %95'te bekler; gerçek bitiş Realtime ile gelir. */
const MAX_FAKE = 95;

/**
 * Sağlayıcı yüzde vermediği için geçen süreye göre tahmini ilerleme:
 * yavaşlayan eğri, tahmini sürede ~%80, sonra %95'e yaklaşır.
 */
export function estimateProgress(startedAt: string, estSeconds: number, now: number): number {
  const elapsed = Math.max(0, (now - new Date(startedAt).getTime()) / 1000);
  return Math.round(MAX_FAKE * (1 - Math.exp((-1.6 * elapsed) / Math.max(estSeconds, 1))));
}

/** Kalan tahmini süre (sn), en az 1. */
export function remainingSeconds(startedAt: string, estSeconds: number, now: number): number {
  const elapsed = (now - new Date(startedAt).getTime()) / 1000;
  return Math.max(1, Math.ceil(estSeconds - elapsed));
}

/** Çeyrek saniyede bir güncellenen saat; işleniyor ekranı ve galeri kartı kullanır. */
export function useNow(active = true, intervalMs = 250): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [active, intervalMs]);
  return now;
}
