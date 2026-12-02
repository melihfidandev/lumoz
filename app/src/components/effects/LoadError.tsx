import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { EmptyIcon, EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { colors } from '@/theme';

/** Efektler yüklenemediğinde (çoğunlukla internet yok). */
export function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <EmptyState
      art={
        <EmptyIcon>
          <Icon name="wifiOff" size={30} color={colors.textMuted} />
        </EmptyIcon>
      }
      title={t('explore.errorTitle')}
      text={t('explore.errorText')}
      action={<Button label={t('explore.retry')} onPress={onRetry} height={48} variant="secondary" />}
    />
  );
}
