import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlanTag, SegmentBar } from '@/components/credits/parts';
import { PurchaseFailedSheet } from '@/components/sheets/PurchaseSheets';
import { usePurchase } from '@/components/store/usePurchase';
import { Button } from '@/components/ui/Button';
import { DashedLine } from '@/components/ui/DashedLine';
import { EmptyIcon, EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { useCreditBalance } from '@/data/balance';
import { upper } from '@/i18n';
import { refillCountdown, shortDay } from '@/lib/credits/format';
import { links } from '@/lib/links';
import { plans } from '@/lib/store';
import { nextRefill, useSubscription } from '@/lib/subscription';
import { useNow } from '@/lib/useNow';
import { colors, fonts } from '@/theme';

/**
 * 09e · Aboneliğim: plan kartı (fiyat, yenilenme), bu haftanın kredisi, dahil olanlar,
 * Gold'da Gold Max'e yükseltme, mağazada aboneliği yönet. Abonelik yoksa GO GOLD.
 */
export default function MyPlanScreen() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const now = useNow(60_000);
  const balance = useCreditBalance();
  const { tier, renewsAt } = useSubscription();
  const purchase = usePurchase((request) => {
    if (request.kind === 'plan') router.replace({ pathname: '/gold-welcome', params: { tier: request.tier } });
  });

  const header = (
    <View style={styles.header}>
      <IconButton icon="arrowLeft" onPress={() => router.back()} accessibilityLabel={t('myPlan.back')} />
      <Text style={styles.headerTitle} accessibilityRole="header">
        {upper(t('myPlan.title'))}
      </Text>
      <View style={styles.headerSpacer} />
    </View>
  );

  if (tier === 'free' || renewsAt === null) {
    return (
      <View
        style={[styles.root, styles.content, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 34) }]}
      >
        {header}
        <View style={styles.none}>
          <EmptyState
            art={
              <EmptyIcon>
                <Icon name="bolt" size={30} color={colors.lime} />
              </EmptyIcon>
            }
            title={t('myPlan.noneTitle')}
            text={t('myPlan.noneText')}
            action={<Button label={t('noCredits.goGold')} height={52} onPress={() => router.replace('/paywall')} />}
          />
        </View>
      </View>
    );
  }

  const plan = plans[tier];
  const refill = nextRefill(renewsAt, now);
  const left = Math.min(balance.data?.subCredits ?? 0, plan.weeklyCredits);
  const name = t(tier === 'gold_max' ? 'plans.goldMax' : 'plans.gold');

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 34) }]}
        showsVerticalScrollIndicator={false}
      >
        {header}

        <View
          style={styles.planCard}
          accessible
          accessibilityLabel={t('myPlan.cardLabel', {
            plan: name,
            price: plan.price,
            date: shortDay(refill, i18n.language),
          })}
        >
          <View style={styles.planTop}>
            <Text style={styles.planSmall}>● {upper(t('myPlan.active'))}</Text>
            <Text style={styles.planLogo}>Lumoz</Text>
          </View>
          <View style={styles.planMiddle}>
            <Text style={styles.planName} numberOfLines={1} adjustsFontSizeToFit>
              {upper(name)}
            </Text>
            <Text style={styles.planPrice}>{t('myPlan.price', { price: plan.price })}</Text>
          </View>
          <DashedLine color="rgba(11,11,12,0.35)" />
          <View style={styles.planBottom}>
            <Text style={styles.planSmall}>{upper(t('myPlan.weekly'))}</Text>
            <Text style={styles.planSmall}>{upper(t('myPlan.renews', { date: shortDay(refill, i18n.language) }))}</Text>
          </View>
        </View>

        <View style={styles.week}>
          <View style={styles.weekTop}>
            <View style={styles.weekLeft}>
              <Text style={styles.label}>{upper(t('credits.thisWeek'))}</Text>
              <Text style={styles.weekNumber}>
                <Text style={[styles.weekNumber, styles.lime]}>{left}</Text>
                <Text style={[styles.weekNumber, styles.weekMax]}> / {plan.weeklyCredits}</Text>
              </Text>
            </View>
            <Text style={styles.creditsLeft}>{t('myPlan.creditsLeft')}</Text>
          </View>
          <SegmentBar value={left} max={plan.weeklyCredits} />
          <View style={styles.refillRow}>
            <Icon name="clock" size={16} color={colors.textMuted} />
            <Text style={styles.refillText}>
              {t('myPlan.refillsTo', { n: plan.weeklyCredits })}{' '}
              <Text style={styles.refillValue}>{refillCountdown(refill, t, now)}</Text>
            </Text>
          </View>
        </View>

        <Text style={styles.section}>{upper(t('myPlan.included'))}</Text>
        <View style={styles.included}>
          {[t('myPlan.includedCredits', { n: plan.weeklyCredits }), t('myPlan.includedLooks')].map((item, i) => (
            <View key={item} style={[styles.includedRow, i === 0 && styles.includedDivider]}>
              <Icon name="tickBold" size={18} strokeWidth={2.4} color={colors.lime} />
              <Text style={styles.includedText}>{item}</Text>
            </View>
          ))}
        </View>

        {tier === 'gold' ? (
          <Pressable
            onPress={() => purchase.buy({ kind: 'plan', tier: 'gold_max' })}
            disabled={purchase.pending !== null}
            accessibilityRole="button"
            accessibilityLabel={`${t('paywall.upgrade')}: ${t('plans.goldMax')}`}
            style={({ pressed }) => [styles.upgrade, pressed && styles.pressed]}
          >
            <View style={styles.upgradeTexts}>
              <View style={styles.upgradeName}>
                <Text style={styles.upgradeTitle}>{t('plans.goldMax')}</Text>
                <PlanTag label={t('plans.maxTag')} />
              </View>
              <Text style={styles.upgradeSub}>
                {t('paywall.upgradeText', { n: plans.gold_max.weeklyCredits, price: plans.gold_max.price })}
              </Text>
            </View>
            {purchase.pending ? (
              <ActivityIndicator size="small" color={colors.lime} />
            ) : (
              <Text style={styles.upgradeAction}>{upper(t('paywall.upgrade'))}</Text>
            )}
          </Pressable>
        ) : null}

        <View style={styles.footer}>
          <Button
            label={t('myPlan.manage')}
            variant="secondary"
            height={56}
            fontSize={15}
            trailing={<Icon name="external" size={16} strokeWidth={2.2} color={colors.text} />}
            onPress={() => void Linking.openURL(links.manageSubscriptions)}
          />
          <Text style={styles.footnote}>{t('myPlan.footnote')}</Text>
        </View>
      </ScrollView>

      <PurchaseFailedSheet open={purchase.failed !== null} onRetry={purchase.retry} onClose={purchase.dismissFailure} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  none: { flex: 1, justifyContent: 'center' },
  content: { flexGrow: 1, paddingHorizontal: 20, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 20, letterSpacing: 0.68, color: colors.text },
  headerSpacer: { width: 44 },
  planCard: { padding: 18, borderRadius: 20, backgroundColor: colors.lime, gap: 14, overflow: 'hidden' },
  planTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  planSmall: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.04, color: colors.textOnLime },
  planLogo: { fontFamily: fonts.logo, fontSize: 18, lineHeight: 20, color: colors.textOnLime },
  planMiddle: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  planName: { flexShrink: 1, fontFamily: fonts.heading, fontSize: 44, lineHeight: 42, color: colors.textOnLime },
  planPrice: { fontFamily: fonts.heading, fontSize: 16, lineHeight: 19, color: colors.textOnLime },
  planBottom: { marginTop: -2, flexDirection: 'row', justifyContent: 'space-between' },
  week: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  weekTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  weekLeft: { gap: 4 },
  label: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.3, color: colors.textMuted },
  weekNumber: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 33, color: colors.text },
  lime: { color: colors.lime },
  weekMax: { fontSize: 18, color: colors.textMuted },
  creditsLeft: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, color: colors.textMuted },
  refillRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  refillText: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17, color: colors.textMuted },
  refillValue: { fontFamily: fonts.label, fontSize: 15, color: colors.text },
  section: {
    marginTop: 2,
    fontFamily: fonts.label,
    fontSize: 14,
    lineHeight: 16,
    letterSpacing: 1.68,
    color: colors.textMuted,
  },
  included: { borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  includedRow: { height: 50, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  includedDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  includedText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: colors.text },
  upgrade: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  pressed: { opacity: 0.85 },
  upgradeTexts: { flex: 1, gap: 4 },
  upgradeName: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  upgradeTitle: { fontFamily: fonts.heading, fontSize: 16, lineHeight: 19, color: colors.text },
  upgradeSub: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17, color: colors.textMuted },
  upgradeAction: { fontFamily: fonts.heading, fontSize: 13, lineHeight: 16, letterSpacing: 0.52, color: colors.lime },
  footer: { marginTop: 'auto', gap: 10 },
  footnote: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18, color: '#6E6E74', textAlign: 'center' },
});
