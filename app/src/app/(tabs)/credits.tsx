import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { BuyCredits } from '@/components/BuyCredits';
import { FreeBalanceCard, GoldPlanCard } from '@/components/credits/BalanceCards';
import { CreditHistory } from '@/components/credits/CreditHistory';
import { GoGoldCard } from '@/components/credits/GoGoldCard';
import { LegalLinks } from '@/components/credits/parts';
import { PurchaseFailedSheet } from '@/components/sheets/PurchaseSheets';
import { requestId, usePurchase } from '@/components/store/usePurchase';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useCreditBalance } from '@/data/balance';
import { useCreditHistory } from '@/data/creditHistory';
import { upper } from '@/i18n';
import { useIntroEligible, useSubscription } from '@/lib/subscription';
import { colors, fonts } from '@/theme';

/** Alınan paketin fiyat düğmesinde tikin kalma süresi. */
const DONE_MS = 1800;

/**
 * 08 / 08-2 · Krediler sekmesi: bakiye (ücretsiz) ya da haftalık Gold kredisi, GO GOLD
 * (sadece ücretsizde), BUY CREDITS, HISTORY. Bu sekmede RESTORE yok (KARARLAR §5).
 */
export default function CreditsScreen() {
  const { t } = useTranslation();
  const balance = useCreditBalance();
  const { refetch: refetchHistory } = useCreditHistory();
  const subscription = useSubscription();
  const [introEligible] = useIntroEligible();
  const [doneId, setDoneId] = useState<string>();
  const purchase = usePurchase((request) => setDoneId(requestId(request)));

  useEffect(() => {
    if (!doneId) return;
    const timer = setTimeout(() => setDoneId(undefined), DONE_MS);
    return () => clearTimeout(timer);
  }, [doneId]);

  // Geçmiş, başka ekranlarda harcanan krediler için sekmeye her dönüşte tazelenir.
  useFocusEffect(
    useCallback(() => {
      void refetchHistory();
    }, [refetchHistory]),
  );

  const { tier, renewsAt } = subscription;

  return (
    <Screen>
      <View style={styles.titles}>
        <Text style={styles.kicker}>● {upper(t('credits.kicker'))}</Text>
        <Text style={styles.title} accessibilityRole="header">
          {upper(t('credits.title'))}
        </Text>
      </View>

      {tier !== 'free' && renewsAt ? (
        <GoldPlanCard
          tier={tier}
          subCredits={balance.data?.subCredits ?? 0}
          packCredits={balance.data?.packCredits ?? 0}
          renewsAt={renewsAt}
          variant="tab"
        />
      ) : (
        <>
          <FreeBalanceCard total={balance.data?.total} />
          <GoGoldCard introEligible={introEligible} onPress={() => router.push('/paywall')} />
        </>
      )}

      <View style={styles.buy}>
        <BuyCredits
          disabled={purchase.pending !== null}
          pendingId={purchase.pending ? requestId(purchase.pending) : undefined}
          doneId={doneId}
          onBuy={(pack) => purchase.buy({ kind: 'pack', pack })}
        />
      </View>

      <CreditHistory />

      <View style={styles.links}>
        <LegalLinks />
      </View>

      <PurchaseFailedSheet open={purchase.failed !== null} onRetry={purchase.retry} onClose={purchase.dismissFailure} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  titles: { gap: 4 },
  kicker: { fontFamily: fonts.label, fontSize: 14, lineHeight: 16, letterSpacing: 1.68, color: colors.lime },
  title: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 34, color: colors.text },
  buy: { marginTop: 4 },
  links: { marginTop: 4 },
});
