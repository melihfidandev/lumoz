import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AlertHeader, AlertSheet } from '@/components/ui/AlertSheet';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme';

/** Hızlı düzenleme: kaydedilmemiş düzenlemeyle çıkılırken (10b silme onayıyla aynı kalıp). */
export function DiscardEditsSheet({
  open,
  onClose,
  onDiscard,
}: {
  open: boolean;
  onClose: () => void;
  onDiscard: () => void;
}) {
  const { t } = useTranslation();
  return (
    <AlertSheet open={open} onClose={onClose} accessibilityLabel={t('quickEdit.discardTitle')}>
      <AlertHeader
        icon="trash"
        iconColor={colors.orange}
        title={t('quickEdit.discardTitle')}
        text={t('quickEdit.discardText')}
      />
      <View style={styles.buttons}>
        <Button
          label={t('quickEdit.keep')}
          variant="secondary"
          height={56}
          fontSize={15}
          stretch
          style={styles.keep}
          onPress={onClose}
        />
        <Button label={t('quickEdit.discard')} variant="danger" height={56} fontSize={15} stretch onPress={onDiscard} />
      </View>
    </AlertSheet>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: 'row', gap: 10 },
  keep: { backgroundColor: colors.black },
});
