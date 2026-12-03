import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AlertHeader, AlertSheet } from '@/components/ui/AlertSheet';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { connectAccount, type Provider } from '@/lib/account';
import { links } from '@/lib/links';
import { alertTone, colors, fonts } from '@/theme';

type ConnectSheetProps = { open: boolean; onClose: () => void; credits: number };

/**
 * 09d · Hesabı Apple ya da Google'a bağla: fotoğraflar ve krediler yeni telefona taşınabilsin.
 * GEÇİCİ: bağlama taklit (gerçek giriş entegrasyon fazında).
 */
export function ConnectSheet({ open, onClose, credits }: ConnectSheetProps) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState<Provider | null>(null);

  const connect = async (provider: Provider) => {
    if (busy) return;
    setBusy(provider);
    try {
      await connectAccount(provider);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onClose();
    } finally {
      setBusy(null);
    }
  };

  return (
    <AlertSheet open={open} onClose={() => !busy && onClose()} accessibilityLabel={t('connect.title')}>
      <AlertHeader
        icon="cloudUp"
        iconColor={alertTone.positive}
        title={t('connect.title')}
        text={t('connect.text', { n: credits })}
      />
      <View style={styles.buttons}>
        <ProviderButton
          provider="apple"
          label={t('connect.apple')}
          busy={busy === 'apple'}
          disabled={busy !== null}
          onPress={() => void connect('apple')}
        />
        <ProviderButton
          provider="google"
          label={t('connect.google')}
          busy={busy === 'google'}
          disabled={busy !== null}
          onPress={() => void connect('google')}
        />
      </View>
      <Text style={styles.legal}>
        {t('connect.legalPrefix')}
        <Text style={[styles.legal, styles.legalLink]} onPress={() => void WebBrowser.openBrowserAsync(links.terms)}>
          {t('credits.terms')}
        </Text>
        {t('connect.legalAnd')}
        <Text style={[styles.legal, styles.legalLink]} onPress={() => void WebBrowser.openBrowserAsync(links.privacy)}>
          {t('connect.privacyPolicy')}
        </Text>
        {t('connect.legalSuffix')}
      </Text>
    </AlertSheet>
  );
}

type ProviderButtonProps = {
  provider: Provider;
  label: string;
  busy: boolean;
  disabled: boolean;
  onPress: () => void;
};

function ProviderButton({ provider, label, busy, disabled, onPress }: ProviderButtonProps) {
  const apple = provider === 'apple';
  const tint = apple ? colors.black : colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ busy }}
      style={({ pressed }) => [styles.button, apple ? styles.apple : styles.google, pressed && styles.pressed]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={tint} />
      ) : apple ? (
        <Icon name="apple" size={20} color={tint} filled />
      ) : (
        <GoogleLogo />
      )}
      <Text style={[styles.buttonText, { color: tint }]}>{label}</Text>
    </Pressable>
  );
}

/** Google'ın renkli "G" logosu (marka kuralı gereği renkleri değiştirilmez). */
function GoogleLogo() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <Path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <Path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <Path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  buttons: { gap: 10 },
  button: {
    height: 56,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  apple: { backgroundColor: colors.cream },
  google: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  pressed: { opacity: 0.85 },
  buttonText: { fontFamily: fonts.bodySemiBold, fontSize: 16, lineHeight: 20 },
  legal: { fontFamily: fonts.body, fontSize: 11.5, lineHeight: 17, color: '#6E6E74', textAlign: 'center' },
  legalLink: { color: colors.textMuted, textDecorationLine: 'underline' },
});
