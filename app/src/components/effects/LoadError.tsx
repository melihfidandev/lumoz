import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { EmptyIcon, EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { colors } from '@/theme';

/** Veri yüklenemediğinde (çoğunlukla internet yok). Varsayılan metinler efektler içindir. */
export function LoadError({ onRetry, title, text }: { onRetry: () => void; title?: string; text?: string }) {
  const { t } = useTranslation();
  return (
    <EmptyState
      art={
        <EmptyIcon>
          <Icon name="wifiOff" size={30} color={colors.textMuted} />
        </EmptyIcon>
      }
      title={title ?? t('explore.errorTitle')}
      text={text ?? t('explore.errorText')}
      action={<Button label={t('explore.retry')} onPress={onRetry} height={48} variant="secondary" />}
    />
  );
}
