import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AlertSheet, SheetTextButton } from '@/components/ui/AlertSheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { requestNotifications } from '@/lib/notifPrompt';
import { colors, fonts } from '@/theme';

type NotifPromptSheetProps = {
  open: boolean;
  onClose: () => void;
  /** Önizlemedeki "New look just dropped: …" için en yeni görünümün adı. */
  newestLook: string;
};

/** 06d · Bildirim ön ekranı (sahte bildirim önizlemesiyle). İlk SAVE'den sonra. */
export function NotifPromptSheet({ open, onClose, newestLook }: NotifPromptSheetProps) {
  const { t } = useTranslation();
  return (
    <AlertSheet open={open} onClose={onClose} accessibilityLabel={t('notifPrompt.title')}>
      <View style={styles.preview} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <FakeNotification when={t('notifPrompt.now')} text={t('notifPrompt.sampleLook', { name: newestLook })} />
        <FakeNotification when={t('notifPrompt.mon')} text={t('notifPrompt.sampleCredits')} faded />
      </View>
      <View style={styles.copy}>
        <Text style={styles.title} accessibilityRole="header">
          {upper(t('notifPrompt.title'))}
        </Text>
        <Text style={styles.text}>{t('notifPrompt.text')}</Text>
      </View>
      <Button
        label={t('notifPrompt.turnOn')}
        height={56}
        onPress={() => {
          void requestNotifications().finally(onClose);
        }}
      />
      <SheetTextButton label={t('common.notNow')} onPress={onClose} />
    </AlertSheet>
  );
}

function FakeNotification({ when, text, faded = false }: { when: string; text: string; faded?: boolean }) {
  return (
    <View style={[styles.card, faded && styles.faded]}>
      <View style={styles.appIcon}>
        <Text style={styles.appIconText}>L</Text>
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardHead}>
          <Text style={styles.app}>Lumoz</Text>
          <Text style={styles.when}>{when}</Text>
        </View>
        <Text style={styles.cardText} numberOfLines={2}>
          {text}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { paddingVertical: 18, paddingHorizontal: 12, borderRadius: 22, backgroundColor: '#1E1E21' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(40,40,44,0.92)',
    borderWidth: 1,
    borderColor: '#333338',
  },
  faded: { opacity: 0.6, transform: [{ scale: 0.95 }], marginTop: 8 },
  appIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appIconText: { fontFamily: fonts.logo, fontSize: 18, lineHeight: 22, color: colors.textOnLime },
  cardBody: { flex: 1, gap: 2 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between' },
  app: { fontFamily: fonts.bodySemiBold, fontSize: 13.5, lineHeight: 17, color: colors.text },
  when: { fontFamily: fonts.body, fontSize: 12, lineHeight: 15, color: colors.textMuted },
  cardText: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17.5, color: colors.textSecondary },
  copy: { gap: 6 },
  title: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 26, letterSpacing: 0.48, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.textMuted },
});
