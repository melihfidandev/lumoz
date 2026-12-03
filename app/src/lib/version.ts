import Constants from 'expo-constants';

/** Uygulamanın sürümü (app.json `version`). */
export const appVersion: string = Constants.expoConfig?.version ?? '0.0.0';

/** "1.10.0" > "1.9.2" gibi sayısal karşılaştırma. a < b ise negatif. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const pb = b.split('.').map((part) => Number.parseInt(part, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}
