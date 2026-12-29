import * as WebBrowser from 'expo-web-browser';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AlertSheet, SheetTextButton } from '@/components/ui/AlertSheet';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useSetAiConsent } from '@/data/aiConsent';
import { upper } from '@/i18n';
import { links } from '@/lib/links';
import { colors, fonts } from '@/theme';

const ROWS = [
  { key: 'send', icon: 'cloudUp' },
  { key: 'face', icon: 'userX' },
  { key: 'delete', icon: 'trash' },
] as const satisfies readonly { key: string; icon: IconName }[];

type AiConsentSheetProps = {
  open: boolean;
  /** shoot = "Oluştur"dan (izin verince çekim başlar) · profile = Profil'deki anahtardan. */
  from: 'shoot' | 'profile';
  onClose: () => void;
  /** İzin sunucuya kaydedildi. */
  onAllowed: () => void;
  onClosed?: () => void;
};

/**
 * Yapay zekâ izni (Apple 5.1.2(i)). Fotoğraf telefondan çıkmadan önce sorulur; izin verilmezse
 * fotoğraf yüklenmez, kredi düşmez ve bir sonraki "Oluştur"da yeniden sorulur.
 */
export function AiConsentSheet({ open, from, onClose, onAllowed, onClosed }: AiConsentSheetProps) {
  const { t } = useTranslation();
  const consent = useSetAiConsent();
  const title = t(from === 'shoot' ? 'consent.title' : 'profile.aiConsent');

  const close = () => {
    if (consent.isPending) return;
    consent.reset();
    onClose();
  };
  const allow = () => {
    if (!consent.isPending) consent.mutate(true, { onSuccess: onAllowed });
  };

  return (
    <AlertSheet open={open} onClose={close} onClosed={onClosed} accessibilityLabel={title}>
      <Text style={styles.title} accessibilityRole="header">
        {upper(title)}
      </Text>
      <View style={styles.rows}>
        {ROWS.map(({ key, icon }) => (
          <View key={key} style={styles.row} accessible>
            <View style={styles.iconBox}>
              <Icon name={icon} size={20} color={colors.lime} />
            </View>
            <View style={styles.rowTexts}>
              <Text style={styles.rowTitle}>{t(`consent.${key}Title`)}</Text>
              <Text style={styles.rowText}>{t(`consent.${key}Text`)}</Text>
            </View>
          </View>
        ))}
      </View>
      {consent.isError ? (
        <Text style={styles.error} accessibilityRole="alert">
          {t('consent.failed')}
        </Text>
      ) : null}
      <Button
        label={t(from === 'shoot' ? 'consent.allowAndGenerate' : 'consent.allow')}
        height={56}
        leading={consent.isPending ? <ActivityIndicator size="small" color={colors.textOnLime} /> : undefined}
        onPress={allow}
      />
      <SheetTextButton label={t('common.notNow')} onPress={close} />
      <Text style={styles.legal}>
        {t('consent.once')}{' '}
        <Text
          style={[styles.legal, styles.link]}
          accessibilityRole="link"
          onPress={() => void WebBrowser.openBrowserAsync(links.privacy)}
        >
          {t('consent.privacy')}
        </Text>
      </Text>
    </AlertSheet>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 24.2, letterSpacing: 0.44, color: colors.text },
  rows: { gap: 14 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.black,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTexts: { flex: 1 },
  rowTitle: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 20, color: colors.text },
  rowText: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19.5, color: colors.textMuted },
  error: { marginTop: -6, fontFamily: fonts.bodyMedium, fontSize: 13.5, lineHeight: 19, color: colors.orange },
  legal: {
    marginTop: -10,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
    color: colors.textMuted,
  },
  link: { color: colors.text, textDecorationLine: 'underline' },
});
