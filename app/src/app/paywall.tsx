import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BuyCredits } from '@/components/BuyCredits';
import { GoldPlanCard } from '@/components/credits/BalanceCards';
import { LegalLinks, PlanTag } from '@/components/credits/parts';
import { PurchaseFailedSheet, type RestoreResult, RestoreSheet } from '@/components/sheets/PurchaseSheets';
import { type PurchaseRequest, requestId, usePurchase } from '@/components/store/usePurchase';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { useCreditBalance } from '@/data/balance';
import { upper } from '@/i18n';
import { type Plan, plans, restorePurchases } from '@/lib/store';
import { type PlanTier, useIntroEligible, useSubscription } from '@/lib/subscription';
import { colors, fonts } from '@/theme';

/**
 * 08b · Modal paywall (rozet, GO GOLD, Profil). Ücretsiz: plan seçimi + START GOLD;
 * teklife uygun değilse "first week" yazılmaz (08b-3). Abone: haftalık kredi + Gold Max'e
 * yükseltme (08b-2). Plan alınınca 08c, paket alınınca panel kapanır. 04c'den açıldıysa
 * (`resume=1`) her alımda kapanır ve çekim kaldığı yerden devam eder.
 */
export default function PaywallScreen() {
  // 04c'den gelindiyse satın alınca 08c gösterilmez: geri dönülür, üretim kendiliğinden başlar.
  const { resume } = useLocalSearchParams<{ resume?: string }>();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const balance = useCreditBalance();
  const subscription = useSubscription();
  const [introEligible] = useIntroEligible();
  const [selected, setSelected] = useState<PlanTier>('gold');
  const [restoring, setRestoring] = useState(false);
  const [restoreResult, setRestoreResult] = useState<RestoreResult | null>(null);

  const purchase = usePurchase((request: PurchaseRequest) => {
    if (request.kind === 'plan' && resume !== '1')
      router.replace({ pathname: '/gold-welcome', params: { tier: request.tier } });
    else router.back();
  });
  const busy = purchase.pending !== null || restoring;

  const restore = async () => {
    if (busy) return;
    setRestoring(true);
    try {
      setRestoreResult((await restorePurchases()) ?? 'none');
    } finally {
      setRestoring(false);
    }
  };

  const { tier, renewsAt } = subscription;
  const subscribed = tier !== 'free' && renewsAt !== null;
  const total = balance.data?.total;
  const plan = plans[selected];
  const intro = introEligible ? plan.introPrice : null;

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          subscribed && styles.contentGold,
          { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 24) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.top}>
          <View style={styles.credits} accessible accessibilityLabel={t('credits.balanceLabel', { n: total ?? 0 })}>
            <Icon name="bolt" size={14} color={colors.lime} />
            <Text style={styles.creditsText}>
              {subscribed ? (total ?? '–') : t('paywall.left', { n: total ?? '–' })}
            </Text>
          </View>
          <IconButton icon="close" onPress={() => router.back()} accessibilityLabel={t('common.close')} />
        </View>

        <View style={styles.titles}>
          <Text style={styles.kicker}>
            ●{' '}
            {upper(
              subscribed
                ? t('paywall.activeKicker', { plan: t(tier === 'gold_max' ? 'plans.goldMax' : 'plans.gold') })
                : t('paywall.kicker'),
            )}
          </Text>
          <Text style={styles.title} accessibilityRole="header">
            {upper(t(subscribed ? 'paywall.activeTitle' : 'paywall.title'))}
          </Text>
        </View>

        {subscribed ? (
          <>
            <GoldPlanCard
              tier={tier}
              subCredits={balance.data?.subCredits ?? 0}
              packCredits={balance.data?.packCredits ?? 0}
              renewsAt={renewsAt}
              variant="paywall"
            />
            {tier === 'gold' ? (
              <UpgradeRow
                busy={purchase.pending?.kind === 'plan'}
                disabled={busy}
                onPress={() => purchase.buy({ kind: 'plan', tier: 'gold_max' })}
              />
            ) : null}
          </>
        ) : (
          <>
            <View style={styles.features}>
              {(['featureCredits', 'featureLooks', 'featureRefund'] as const).map((key) => (
                <View key={key} style={styles.feature}>
                  <Icon name="tick" size={18} strokeWidth={2.4} color={colors.lime} />
                  <Text style={styles.featureText}>{t(`paywall.${key}`, { n: plans.gold.weeklyCredits })}</Text>
                </View>
              ))}
            </View>
            <View style={styles.plans} accessibilityRole="radiogroup">
              <PlanOption
                plan={plans.gold}
                introEligible={introEligible}
                selected={selected === 'gold'}
                onPress={() => setSelected('gold')}
              />
              <PlanOption
                plan={plans.gold_max}
                introEligible={introEligible}
                selected={selected === 'gold_max'}
                onPress={() => setSelected('gold_max')}
              />
            </View>
          </>
        )}

        <BuyCredits
          disabled={busy}
          pendingId={purchase.pending ? requestId(purchase.pending) : undefined}
          onBuy={(pack) => purchase.buy({ kind: 'pack', pack })}
        />

        {subscribed ? (
          <View style={styles.footerGold}>
            <LegalLinks onRestore={() => void restore()} />
          </View>
        ) : (
          <View style={styles.footer}>
            <Button
              label={t(selected === 'gold_max' ? 'paywall.startGoldMax' : 'paywall.startGold')}
              height={58}
              leading={
                purchase.pending?.kind === 'plan' ? (
                  <ActivityIndicator size="small" color={colors.textOnLime} />
                ) : undefined
              }
              onPress={() => {
                if (!busy) purchase.buy({ kind: 'plan', tier: selected });
              }}
            />
            <Text style={styles.legal}>
              {intro
                ? t('paywall.legalIntro', { intro, price: plan.price })
                : t('paywall.legal', { price: plan.price })}
            </Text>
            <LegalLinks onRestore={() => void restore()} />
          </View>
        )}
      </ScrollView>

      <PurchaseFailedSheet open={purchase.failed !== null} onRetry={purchase.retry} onClose={purchase.dismissFailure} />
      <RestoreSheet result={restoreResult} onClose={() => setRestoreResult(null)} />
    </View>
  );
}

type PlanOptionProps = { plan: Plan; introEligible: boolean; selected: boolean; onPress: () => void };

/** Plan seçeneği: radyo + ad + haftalık kredi + fiyat. Gold'da MOST POPULAR, Gold Max'te MAX. */
function PlanOption({ plan, introEligible, selected, onPress }: PlanOptionProps) {
  const { t } = useTranslation();
  const max = plan.tier === 'gold_max';
  const intro = introEligible ? plan.introPrice : null;
  const name = t(max ? 'plans.goldMax' : 'plans.gold');
  const priceNote = t(intro ? 'paywall.firstWeek' : 'paywall.perWeek');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${name}, ${t('paywall.perWeekCredits', { n: plan.weeklyCredits })}, ${intro ?? plan.price} ${priceNote}`}
      style={[styles.option, selected && styles.optionSelected]}
    >
      <View style={[styles.radio, selected ? styles.radioOn : styles.radioOff]}>
        {selected ? <View style={styles.radioDot} /> : null}
      </View>
      <View style={styles.optionTexts}>
        <View style={styles.optionNameRow}>
          <Text style={styles.optionName}>{name}</Text>
          {max ? <PlanTag label={t('plans.maxTag')} /> : null}
        </View>
        <Text style={styles.optionSub}>{t('paywall.perWeekCredits', { n: plan.weeklyCredits })}</Text>
      </View>
      <View style={styles.optionPrice}>
        <Text style={styles.priceValue}>{intro ?? plan.price}</Text>
        <Text style={styles.priceNote}>{priceNote}</Text>
      </View>
      {plan.tier === 'gold' ? (
        <View style={styles.popular}>
          <Text style={styles.popularText}>{upper(t('paywall.mostPopular'))}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/** 08b-2 · Gold üyeye Gold Max yükseltmesi (anında; kredi 350'ye çıkar). */
function UpgradeRow({ busy, disabled, onPress }: { busy: boolean; disabled: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  const max = plans.gold_max;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${t('paywall.upgrade')}: ${t('plans.goldMax')}, ${t('paywall.upgradeText', { n: max.weeklyCredits, price: max.price })}`}
      style={({ pressed }) => [styles.upgrade, pressed && styles.pressed]}
    >
      <View style={styles.upgradeTexts}>
        <View style={styles.optionNameRow}>
          <Text style={styles.upgradeName}>{t('plans.goldMax')}</Text>
          <PlanTag label={t('plans.maxTag')} />
        </View>
        <Text style={styles.upgradeSub}>{t('paywall.upgradeText', { n: max.weeklyCredits, price: max.price })}</Text>
      </View>
      {busy ? (
        <ActivityIndicator size="small" color={colors.lime} />
      ) : (
        <Text style={styles.upgradeAction}>{upper(t('paywall.upgrade'))}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  content: { flexGrow: 1, paddingHorizontal: 20, gap: 14 },
  contentGold: { gap: 16 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  credits: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  creditsText: { fontFamily: fonts.label, fontSize: 16, lineHeight: 18, color: colors.text },
  titles: { gap: 8 },
  kicker: { fontFamily: fonts.label, fontSize: 14, lineHeight: 16, letterSpacing: 1.68, color: colors.lime },
  title: { fontFamily: fonts.heading, fontSize: 34, lineHeight: 36, color: colors.text },
  features: { gap: 8 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 18, color: '#D8D8D3' },
  plans: { gap: 10 },
  // Seçili kenarlık 2px; iç boşluk 1px azalır ki seçim değişince kutular kaymasın.
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  optionSelected: { padding: 15, borderWidth: 2, borderColor: colors.lime },
  radio: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: colors.lime },
  radioOff: { borderWidth: 2, borderColor: '#4A4A50' },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.black },
  optionTexts: { flex: 1, gap: 3 },
  optionNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  optionName: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 20, color: colors.text },
  optionSub: { fontFamily: fonts.body, fontSize: 12, lineHeight: 15, color: colors.textMuted },
  optionPrice: { alignItems: 'flex-end', gap: 2 },
  priceValue: { fontFamily: fonts.heading, fontSize: 16, lineHeight: 19, color: colors.text },
  priceNote: { fontFamily: fonts.body, fontSize: 11, lineHeight: 14, color: colors.textMuted },
  popular: {
    position: 'absolute',
    right: 14,
    top: -10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: colors.lime,
  },
  popularText: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.04, color: colors.textOnLime },
  upgrade: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  pressed: { opacity: 0.85 },
  upgradeTexts: { flex: 1, gap: 4 },
  upgradeName: { fontFamily: fonts.heading, fontSize: 16, lineHeight: 19, color: colors.text },
  upgradeSub: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17, color: colors.textMuted },
  upgradeAction: { fontFamily: fonts.heading, fontSize: 13, lineHeight: 16, letterSpacing: 0.52, color: colors.lime },
  footer: { marginTop: 'auto', gap: 14 },
  footerGold: { marginTop: 'auto', paddingTop: 2 },
  legal: {
    marginTop: -4,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
    color: '#6E6E74',
    textAlign: 'center',
  },
});
