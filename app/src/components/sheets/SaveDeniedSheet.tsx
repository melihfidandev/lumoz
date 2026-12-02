import { useTranslation } from 'react-i18next';
import { Linking, StyleSheet, View } from 'react-native';

import { AlertHeader, AlertSheet, SheetTextButton } from '@/components/ui/AlertSheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { colors, fonts } from '@/theme';

/** 06c · Kaydetme izni yok (sadece iOS). Ön ekran yok; izin reddedilince açılır. */
export function SaveDeniedSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <AlertSheet open={open} onClose={onClose} accessibilityLabel={t('saveDenied.title')}>
      <AlertHeader
        icon="gallery"
        iconColor={colors.textMuted}
        badge={{ text: '!', background: colors.orange }}
        title={t('saveDenied.title')}
        text={t('saveDenied.text')}
      />
      <View style={styles.path}>
        <Text style={styles.pathText}>{upper(t('saveDenied.path'))}</Text>
        <Text style={styles.pathValue}>{upper(t('saveDenied.value'))}</Text>
      </View>
      <Button
        label={t('common.openSettings')}
        height={56}
        onPress={() => {
          onClose();
          void Linking.openSettings();
        }}
      />
      <SheetTextButton label={t('common.notNow')} onPress={onClose} />
    </AlertSheet>
  );
}

const styles = StyleSheet.create({
  path: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.black,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pathText: { flexShrink: 1, fontFamily: fonts.label, fontSize: 12, lineHeight: 14, letterSpacing: 1.2, color: colors.textMuted },
  pathValue: { fontFamily: fonts.label, fontSize: 12, lineHeight: 14, letterSpacing: 0.96, color: colors.lime },
});
