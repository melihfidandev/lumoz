import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AlertHeader, AlertSheet, SheetTextButton } from '@/components/ui/AlertSheet';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, fonts } from '@/theme';

type OfflineSheetProps = { open: boolean; onClose: () => void; onRetry: () => void };

/** 10e · İnternet yok. Üretim isteği sunucuya ulaşmadığında; kredi düşmedi. */
export function OfflineSheet({ open, onClose, onRetry }: OfflineSheetProps) {
  const { t } = useTranslation();
  return (
    <AlertSheet open={open} onClose={onClose} accessibilityLabel={t('offline.title')}>
      <AlertHeader icon="wifiOff" iconColor={colors.textMuted} title={t('offline.title')} text={t('offline.text')} />
      <View style={styles.row}>
        <Icon name="tickBold" size={18} strokeWidth={2.4} color={colors.lime} />
        <Text style={styles.rowText}>{t('offline.noCharge')}</Text>
      </View>
      <Button
        label={t('offline.retry')}
        height={56}
        onPress={() => {
          onClose();
          onRetry();
        }}
      />
      <SheetTextButton label={t('common.notNow')} onPress={onClose} />
    </AlertSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.black,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 18, color: colors.text },
});
