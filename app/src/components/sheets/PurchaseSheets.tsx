import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { AlertHeader, AlertSheet, SheetTextButton } from '@/components/ui/AlertSheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import type { PlanTier } from '@/lib/subscription';
import { alertTone, colors, fonts } from '@/theme';

type FailedProps = { onRetry: () => void; onClose: () => void };

/**
 * 10f içeriği. Başka bir panelin (04c) içinde de gösterilir: panel kapanıp açılmaz,
 * içerik değişir (KARARLAR §5).
 */
export function PurchaseFailedContent({ onRetry, onClose }: FailedProps) {
  const { t } = useTranslation();
  return (
    <>
      <AlertHeader
        icon="card"
        iconColor={alertTone.neutral}
        badge={{ text: '!', background: colors.orange }}
        title={t('purchase.failedTitle')}
        text={t('purchase.failedText')}
      />
      <Button label={t('purchase.tryAgain')} height={56} onPress={onRetry} />
      <SheetTextButton label={t('common.notNow')} onPress={onClose} />
    </>
  );
}

/** 10f · Satın alma başarısız (gerçek hata; kullanıcı iptali değil). */
export function PurchaseFailedSheet({ open, onRetry, onClose }: FailedProps & { open: boolean }) {
  const { t } = useTranslation();
  return (
    <AlertSheet open={open} onClose={onClose} accessibilityLabel={t('purchase.failedTitle')}>
      <PurchaseFailedContent onRetry={onRetry} onClose={onClose} />
    </AlertSheet>
  );
}

/** Geri yükleme sonucu: bulunan plan ya da 'none'. */
export type RestoreResult = PlanTier | 'none';

/** 10a · Geri yüklendi / 10a-2 · Geri yüklenecek bir şey yok. */
export function RestoreSheet({ result, onClose }: { result: RestoreResult | null; onClose: () => void }) {
  const { t } = useTranslation();
  // Kapanış animasyonu sırasında içerik boşalmasın.
  const shown = result ?? 'none';
  const restored = shown !== 'none';
  const plan = shown === 'gold_max' ? t('plans.goldMax') : t('plans.gold');
  return (
    <AlertSheet
      open={result !== null}
      onClose={onClose}
      accessibilityLabel={t(restored ? 'restore.doneTitle' : 'restore.noneTitle')}
    >
      {restored ? (
        <AlertHeader
          icon="tickBold"
          iconColor={alertTone.positive}
          title={t('restore.doneTitle')}
          text={t('restore.doneText', { plan })}
        />
      ) : (
        <>
          <AlertHeader
            icon="searchMinus"
            iconColor={alertTone.neutral}
            title={t('restore.noneTitle')}
            text={t('restore.noneText')}
          />
          <Text style={styles.hint}>{t('restore.noneHint')}</Text>
        </>
      )}
      <Button label={t('common.ok')} height={56} onPress={onClose} />
    </AlertSheet>
  );
}

const styles = StyleSheet.create({
  hint: { marginTop: -4, fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.textMuted },
});
