import { useTranslation } from 'react-i18next';

import { InfoBox } from '@/components/ui/InfoBox';
import type { Effect } from '@/data/effects';
import { localized } from '@/lib/localized';

/** Efektin fotoğraf seçme ipucu (`effects.tip`). İpucu yoksa hiçbir şey çizmez. */
export function EffectTip({ effect }: { effect: Effect }) {
  const { i18n } = useTranslation();
  const tip = localized(effect.tip, i18n.language);
  return tip ? <InfoBox icon="bulb" text={tip} /> : null;
}
