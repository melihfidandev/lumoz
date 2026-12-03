import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AlertHeader, AlertSheet } from '@/components/ui/AlertSheet';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { alertTone, colors, fonts } from '@/theme';

type DeleteAccountSheetProps = {
  open: boolean;
  onClose: () => void;
  /** Abonelik varsa "Gold iptal edilmez" notu gösterilir. */
  subscribed: boolean;
  /** Silme bitince çözülür; hata fırlatırsa panel açık kalır ve hata yazılır. */
  onDelete: () => Promise<void>;
};

/** 10c · Hesabı sil (Apple zorunlu). Silme sürerken panel kapanmaz. */
export function DeleteAccountSheet({ open, onClose, subscribed, onDelete }: DeleteAccountSheetProps) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const close = () => {
    if (busy) return;
    setFailed(false);
    onClose();
  };

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await onDelete();
    } catch (error) {
      console.warn('[account] delete', error);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertSheet open={open} onClose={close} accessibilityLabel={t('deleteAccount.title')}>
      <AlertHeader
        icon="userX"
        iconColor={alertTone.destructive}
        title={t('deleteAccount.title')}
        text={t('deleteAccount.text')}
      />
      {subscribed ? (
        <View style={styles.note}>
          <Icon name="info" size={18} color={colors.textMuted} />
          <Text style={styles.noteText}>
            {t('deleteAccount.notePrefix')}
            <Text style={[styles.noteText, styles.noteStrong]}>{t('deleteAccount.noteStore')}</Text>
            {t('deleteAccount.noteSuffix')}
          </Text>
        </View>
      ) : null}
      {failed ? (
        <Text style={styles.error} accessibilityRole="alert">
          {t('deleteAccount.failed')}
        </Text>
      ) : null}
      <View style={styles.buttons}>
        <Button
          label={t('common.cancel')}
          variant="secondary"
          height={56}
          fontSize={15}
          stretch
          style={styles.cancel}
          onPress={close}
        />
        <Button
          label={t('deleteAccount.delete')}
          variant="danger"
          height={56}
          fontSize={15}
          stretch
          leading={busy ? <ActivityIndicator size="small" color={colors.black} /> : undefined}
          onPress={() => void remove()}
        />
      </View>
    </AlertSheet>
  );
}

const styles = StyleSheet.create({
  note: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.black,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  noteText: { flex: 1, fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.textMuted },
  noteStrong: { color: colors.text },
  error: { marginTop: -6, fontFamily: fonts.bodyMedium, fontSize: 13.5, lineHeight: 19, color: colors.orange },
  buttons: { flexDirection: 'row', gap: 10 },
  cancel: { backgroundColor: colors.black },
});
