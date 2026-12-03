import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';
import { useMMKVBoolean } from 'react-native-mmkv';

import { AlertHeader, AlertSheet } from '@/components/ui/AlertSheet';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { useUserId } from '@/lib/session';
import { storage, StorageKeys } from '@/lib/storage';
import { restorePurchases } from '@/lib/store';
import { type PlanTier, weeklyCredits } from '@/lib/subscription';
import { colors, fonts } from '@/theme';

/** 10d · Gold geri geldi: yeni telefonda / yeniden kurulumda mağazada aktif abonelik bulundu. */
export function WelcomeBackSheet({ tier, onClose }: { tier: PlanTier | null; onClose: () => void }) {
  const { t } = useTranslation();
  const [shown, setShown] = useState<PlanTier>('gold');
  if (tier !== null && tier !== shown) setShown(tier);
  const account = t(Platform.OS === 'ios' ? 'welcomeBack.appleId' : 'welcomeBack.googleAccount');

  return (
    <AlertSheet open={tier !== null} onClose={onClose} accessibilityLabel={t('welcomeBack.title')}>
      <AlertHeader
        icon="bolt"
        iconColor={colors.lime}
        badge={{ text: upper(t('plans.gold')), background: colors.cream, pill: true }}
        title={t('welcomeBack.title')}
        text={t('welcomeBack.text', {
          plan: t(shown === 'gold_max' ? 'plans.goldMax' : 'plans.gold'),
          account,
        })}
      />
      <View style={styles.week} accessible accessibilityLabel={t('welcomeBack.weekLabel', { n: weeklyCredits[shown] })}>
        <Text style={styles.weekLabel}>{upper(t('credits.thisWeek'))}</Text>
        <View style={styles.weekValue}>
          <Icon name="bolt" size={14} color={colors.lime} filled />
          <Text style={styles.weekNumber}>{weeklyCredits[shown]}</Text>
        </View>
      </View>
      <Text style={styles.note}>{t('welcomeBack.note')}</Text>
      <Button
        label={t('goldWelcome.start')}
        height={56}
        onPress={() => {
          onClose();
          router.push('/new-shot');
        }}
      />
    </AlertSheet>
  );
}

/**
 * İlk açılışta (onboarding'den sonra, oturum hazırken) bir kez sessizce mağazaya bakar;
 * aktif abonelik varsa 10d'yi gösterir. GEÇİCİ: taklit mağaza; gerçeği RevenueCat.
 */
export function FirstLaunchGoldCheck() {
  const userId = useUserId();
  const [checked, setChecked] = useMMKVBoolean(StorageKeys.goldChecked, storage);
  const [found, setFound] = useState<PlanTier | null>(null);

  useEffect(() => {
    if (checked || userId === null) return;
    let cancelled = false;
    restorePurchases()
      .then((tier) => {
        if (cancelled) return;
        setChecked(true);
        setFound(tier);
      })
      .catch((error: unknown) => console.warn('[store] silent check', error));
    return () => {
      cancelled = true;
    };
  }, [checked, userId, setChecked]);

  return <WelcomeBackSheet tier={found} onClose={() => setFound(null)} />;
}

const styles = StyleSheet.create({
  week: {
    height: 56,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.black,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weekLabel: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.3, color: colors.textMuted },
  weekValue: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  weekNumber: { fontFamily: fonts.label, fontSize: 18, lineHeight: 20, color: colors.lime },
  note: { marginTop: -4, fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.textMuted },
});
