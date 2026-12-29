import { useEffect, useEffectEvent, useState } from 'react';

/** Bitmeden %95'te bekler; gerçek bitiş Realtime ile gelir. */
const MAX_FAKE = 95;

/** Sonuç gelince çubuk bu sürede %100'e dolar, "Bitiş" tiki görünsün diye kısa bir an bekler. */
const FILL_MS = 500;
const HOLD_MS = 350;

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

/** İş bitince çubuğun kalan kısmını doldurur (0 → 1); dolup kısa beklemeden sonra `onFilled`. */
export function useFinishFill(finished: boolean, onFilled: () => void): number {
  const [fill, setFill] = useState(0);
  const done = useEffectEvent(onFilled);
  useEffect(() => {
    if (!finished) return;
    const startedAt = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      const t = Math.min(1, (Date.now() - startedAt) / FILL_MS);
      setFill(1 - (1 - t) ** 2);
      if (t < 1) frame = requestAnimationFrame(tick);
      else timer = setTimeout(() => done(), HOLD_MS);
    };
    let frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [finished]);
  return fill;
}
