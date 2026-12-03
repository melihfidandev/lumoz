import * as StoreReview from 'expo-store-review';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogoAnchor } from '@/components/system/Splash';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { AppConfig } from '@/data/appConfig';
import { upper } from '@/i18n';
import { links } from '@/lib/links';
import { localized } from '@/lib/localized';
import { storage, StorageKeys } from '@/lib/storage';
import { useNow } from '@/lib/useNow';
import { appVersion, compareVersions } from '@/lib/version';
import { colors, fonts } from '@/theme';

function devNextGate() {
  if (storage.getString(StorageKeys.devAppGate) === 'update') storage.set(StorageKeys.devAppGate, 'maintenance');
  else storage.remove(StorageKeys.devAppGate);
}

type GateLayoutProps = {
  icon: IconName;
  tint: string;
  kicker: string;
  title: string;
  text: string;
  children?: ReactNode;
  action: ReactNode;
};

/** 11a / 11b ortak iskelet: logo, 128px ikon kutusu, ortalanmış metin, altta tek düğme. Kapanmaz. */
function GateLayout({ icon, tint, kicker, title, text, children, action }: GateLayoutProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[styles.root, { paddingTop: Math.max(insets.top, 20) + 6, paddingBottom: Math.max(insets.bottom, 40) }]}
      accessibilityViewIsModal
    >
      {/* SADECE GELİŞTİRME: logoya uzun basmak Developer'daki yerel kapıyı ilerletir (11a → 11b → kapalı). */}
      <Pressable onLongPress={__DEV__ ? devNextGate : undefined} accessible={false} style={styles.logoBox}>
        <LogoAnchor>
          <Text style={styles.logo}>Lumoz</Text>
        </LogoAnchor>
      </Pressable>
      <View style={styles.iconBox}>
        <Icon name={icon} size={56} strokeWidth={1.6} color={tint} />
      </View>
      <View style={styles.copy}>
        <Text style={[styles.kicker, { color: tint }]}>● {upper(kicker)}</Text>
        <Text style={styles.title} accessibilityRole="header">
          {upper(title)}
        </Text>
        <Text style={styles.text}>{text}</Text>
      </View>
      {children}
      <View style={styles.bottom}>{action}</View>
    </View>
  );
}

/** 11a · Güncelleme gerekli. */
export function ForceUpdateScreen({ config }: { config?: AppConfig }) {
  const { t } = useTranslation();
  // Sadece gerçekten daha yeni bir sürüm varsa (geliştirici menüsünden açılınca olmayabilir).
  const latest = config && compareVersions(config.latestVersion, appVersion) > 0 ? config.latestVersion : undefined;

  const openStore = () => {
    const url = StoreReview.storeUrl() ?? (Platform.OS === 'ios' ? links.appStore : links.playStore);
    void Linking.openURL(url);
  };

  return (
    <GateLayout
      icon="arrowUpCircle"
      tint={colors.lime}
      kicker={t('gate.updateKicker')}
      title={t('gate.updateTitle')}
      text={t('gate.updateText')}
      action={<Button label={t('gate.updateNow')} height={56} onPress={openStore} />}
    >
      <View style={styles.versions}>
        <Text style={[styles.version, styles.versionOld]}>{upper(t('gate.yourVersion', { v: appVersion }))}</Text>
        {latest ? (
          <Text style={[styles.version, styles.versionNew]}>{upper(t('gate.newVersion', { v: latest }))}</Text>
        ) : null}
      </View>
    </GateLayout>
  );
}

const MINUTE = 60_000;

type Eta = { unit: 'minutes' | 'hours'; n: number };

/** "15 MIN" / "2 HR": dakikalar 5'e yuvarlanır; süre geçtiyse null (satır gizlenir). */
function backIn(until: Date | null, now: number): Eta | null {
  if (!until) return null;
  const minutes = Math.ceil((until.getTime() - now) / MINUTE);
  if (minutes <= 0) return null;
  if (minutes < 60) return { unit: 'minutes', n: Math.max(5, Math.ceil(minutes / 5) * 5) };
  return { unit: 'hours', n: Math.ceil(minutes / 60) };
}

/** 11b · Bakım. TRY AGAIN yeniden sorar; bakımda dakikada bir kendiliğinden de bakılır. */
export function MaintenanceScreen({
  config,
  checking,
  onRetry,
}: {
  config?: AppConfig;
  checking: boolean;
  onRetry: () => void;
}) {
  const { t, i18n } = useTranslation();
  const now = useNow(30_000);
  const eta = backIn(config?.maintenanceUntil ?? null, now);
  const custom = config?.maintenanceMessage ? localized(config.maintenanceMessage, i18n.language) : '';

  return (
    <GateLayout
      icon="wrench"
      tint={colors.textMuted}
      kicker={t('gate.maintenanceKicker')}
      title={t('gate.maintenanceTitle')}
      text={custom || t('gate.maintenanceText')}
      action={
        <Button
          label={t('gate.tryAgain')}
          variant="secondary"
          height={56}
          leading={checking ? <ActivityIndicator size="small" color={colors.text} /> : undefined}
          onPress={() => !checking && onRetry()}
        />
      }
    >
      {eta ? (
        <View style={styles.eta}>
          <Icon name="clock" size={18} color={colors.textMuted} />
          <Text style={styles.etaText}>
            {t('gate.backIn')} <Text style={styles.etaValue}>{upper(t(`gate.${eta.unit}`, { n: eta.n }))}</Text>
          </Text>
        </View>
      ) : null}
    </GateLayout>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 24, backgroundColor: colors.black },
  logoBox: { alignSelf: 'flex-start' },
  logo: { fontFamily: fonts.logo, fontSize: 32, lineHeight: 36, color: colors.text },
  iconBox: {
    marginTop: 64,
    alignSelf: 'center',
    width: 128,
    height: 128,
    borderRadius: 32,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { marginTop: 32, gap: 12, alignItems: 'center' },
  kicker: { fontFamily: fonts.label, fontSize: 14, lineHeight: 16, letterSpacing: 1.68 },
  title: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 32, color: colors.text, textAlign: 'center' },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22.5, color: '#B4B4B0', textAlign: 'center' },
  versions: { marginTop: 28, flexDirection: 'row', justifyContent: 'center', gap: 10 },
  version: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    fontFamily: fonts.label,
    fontSize: 13,
    lineHeight: 15,
    letterSpacing: 1.04,
  },
  versionOld: { color: colors.textMuted },
  versionNew: { color: colors.lime },
  eta: {
    marginTop: 28,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  etaText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.text },
  etaValue: { fontFamily: fonts.label, fontSize: 15, color: colors.lime },
  bottom: { marginTop: 'auto', paddingTop: 32 },
});
