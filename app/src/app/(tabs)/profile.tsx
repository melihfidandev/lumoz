import { useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import * as StoreReview from 'expo-store-review';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, StyleSheet } from 'react-native';

import { DevToolsSection } from '@/components/dev/DevToolsSection';
import { ConnectCard, DeleteAccountRow, ProfileBalanceCard, ProfileHeader } from '@/components/profile/ProfileParts';
import { AiConsentSheet } from '@/components/sheets/AiConsentSheet';
import { CodeSheet } from '@/components/sheets/CodeSheet';
import { ConnectSheet } from '@/components/sheets/ConnectSheet';
import { DeleteAccountSheet } from '@/components/sheets/DeleteAccountSheet';
import { type RestoreResult, RestoreSheet } from '@/components/sheets/PurchaseSheets';
import { Icon } from '@/components/ui/Icon';
import { ListGroup, ListRow } from '@/components/ui/ListRow';
import { Screen } from '@/components/ui/Screen';
import { Switch } from '@/components/ui/Switch';
import { Text } from '@/components/ui/Text';
import { useAiConsent, useSetAiConsent } from '@/data/aiConsent';
import { useCreditBalance } from '@/data/balance';
import { currentLanguage, languages } from '@/i18n';
import { deleteAccount, useLinkedProvider, useNewLookAlerts } from '@/lib/account';
import { links } from '@/lib/links';
import { restorePurchases } from '@/lib/store';
import { useSubscription } from '@/lib/subscription';
import { colors } from '@/theme';

type Sheet = 'none' | 'connect' | 'code' | 'consent' | 'delete';

/**
 * 09 / 09-2 · Profil: hesap (misafirse Apple/Google bağla kartı), bakiye ya da haftalık Gold,
 * ACCOUNT (abonelik, geri yükle, kod, dil, bildirim), SUPPORT, hesap silme.
 */
export default function ProfileScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const balance = useCreditBalance();
  const subscription = useSubscription();
  const provider = useLinkedProvider();
  const alerts = useNewLookAlerts(() => void Linking.openSettings());
  const { data: aiAllowed = false } = useAiConsent();
  const aiConsent = useSetAiConsent();
  const [sheet, setSheet] = useState<Sheet>('none');
  const [restoring, setRestoring] = useState(false);
  const [restoreResult, setRestoreResult] = useState<RestoreResult | null>(null);

  const subscribed = subscription.tier !== 'free';
  const close = () => setSheet('none');

  const restore = async () => {
    setRestoring(true);
    try {
      setRestoreResult((await restorePurchases()) ?? 'none');
    } finally {
      setRestoring(false);
    }
  };

  const rate = async () => {
    if (await StoreReview.isAvailableAsync()) await StoreReview.requestReview();
    else if (StoreReview.storeUrl()) await Linking.openURL(StoreReview.storeUrl() ?? '');
  };

  return (
    <Screen>
      <ProfileHeader tier={subscription.tier} provider={provider} />
      {provider === null ? <ConnectCard onPress={() => setSheet('connect')} /> : null}
      <ProfileBalanceCard balance={balance.data} subscription={subscription} />

      <Text variant="label" style={styles.section}>
        {t('profile.account')}
      </Text>
      <ListGroup>
        <ListRow label={t('profile.subscription')} onPress={() => router.push(subscribed ? '/my-plan' : '/paywall')} />
        <ListRow label={t('profile.restore')} busy={restoring} onPress={() => void restore()} />
        <ListRow
          label={t('profile.useCode')}
          icon={<Icon name="ticket" size={20} strokeWidth={1.8} color={colors.lime} />}
          onPress={() => setSheet('code')}
        />
        <ListRow
          label={t('profile.language')}
          value={languages[currentLanguage()].label}
          icon={<Icon name="globe" size={20} strokeWidth={1.8} color={colors.textMuted} />}
          onPress={() => router.push('/language')}
        />
        <ListRow
          label={t('profile.newLookAlerts')}
          onPress={() => {
            Haptics.selectionAsync();
            void alerts.set(!alerts.enabled);
          }}
          checked={alerts.enabled}
          trailing={<Switch value={alerts.enabled} />}
        />
        <ListRow
          label={t('profile.aiConsent')}
          value={aiConsent.isError ? t('profile.tryAgain') : undefined}
          onPress={() => {
            Haptics.selectionAsync();
            // Kapatmak hemen; açmak için önce neye izin verildiği gösterilir.
            if (aiAllowed) aiConsent.mutate(false);
            else setSheet('consent');
          }}
          checked={aiAllowed}
          busy={aiConsent.isPending}
          trailing={<Switch value={aiAllowed} />}
          last
        />
      </ListGroup>

      <Text variant="label" style={styles.section}>
        {t('profile.support')}
      </Text>
      <ListGroup>
        <ListRow
          label={t('profile.legal')}
          trailing={<Icon name="external" size={16} strokeWidth={2.2} color={colors.textMuted} />}
          onPress={() => void WebBrowser.openBrowserAsync(links.legal)}
        />
        <ListRow label={t('profile.help')} onPress={() => void WebBrowser.openBrowserAsync(links.help)} />
        <ListRow label={t('profile.rate')} onPress={() => void rate()} last />
      </ListGroup>

      <DeleteAccountRow onPress={() => setSheet('delete')} />

      {__DEV__ ? <DevToolsSection /> : null}

      <ConnectSheet open={sheet === 'connect'} onClose={close} credits={balance.data?.total ?? 0} />
      <CodeSheet open={sheet === 'code'} onClose={close} />
      <AiConsentSheet open={sheet === 'consent'} from="profile" onClose={close} onAllowed={close} />
      <DeleteAccountSheet
        open={sheet === 'delete'}
        onClose={close}
        subscribed={subscribed}
        onDelete={async () => {
          await deleteAccount(() => queryClient.clear());
          close();
          router.navigate('/');
        }}
      />
      <RestoreSheet result={restoreResult} onClose={() => setRestoreResult(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 4 },
});
