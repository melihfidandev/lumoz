import * as WebBrowser from 'expo-web-browser';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { refillCountdown } from '@/lib/credits/format';
import { links } from '@/lib/links';
import { nextRefill, type PlanTier, weeklyCredits } from '@/lib/subscription';
import { useNow } from '@/lib/useNow';
import { colors, fonts } from '@/theme';

import { PlanTag, SegmentBar } from './parts';

/** 08 · Ücretsiz plan bakiyesi. */
export function FreeBalanceCard({ total }: { total: number | undefined }) {
  const { t } = useTranslation();
  return (
    <View
      style={[styles.card, styles.freeCard]}
      accessible
      accessibilityLabel={`${t('credits.balance')}: ${t('credits.balanceLabel', { n: total ?? 0 })}. ${t('credits.freePlan')}`}
    >
      <View style={styles.freeLeft}>
        <Text style={styles.label}>{upper(t('credits.balance'))}</Text>
        <View style={styles.freeValue}>
          <Icon name="bolt" size={30} color={colors.lime} filled />
          <Text style={styles.freeNumber}>{total ?? '–'}</Text>
        </View>
      </View>
      <Text style={styles.freePlan}>{upper(t('credits.freePlan'))}</Text>
    </View>
  );
}

type GoldPlanCardProps = {
  tier: PlanTier;
  subCredits: number;
  packCredits: number;
  renewsAt: string;
  /** tab = 08-2 (paket kredisi satırı) · paywall = 08b-2 (daha küçük, sadece Manage plan). */
  variant: 'tab' | 'paywall';
};

/** Abonenin haftalık kredisi: kalan / toplam, dolum geri sayımı, 20 parçalı çubuk. */
export function GoldPlanCard({ tier, subCredits, packCredits, renewsAt, variant }: GoldPlanCardProps) {
  const { t } = useTranslation();
  const now = useNow(60_000);
  const max = weeklyCredits[tier];
  const left = Math.min(subCredits, max);
  const countdown = refillCountdown(nextRefill(renewsAt, now), t, now);
  const plan = t(tier === 'gold_max' ? 'plans.goldMax' : 'plans.gold');
  const tab = variant === 'tab';

  return (
    <View style={[styles.card, tab ? styles.goldTab : styles.goldPaywall]}>
      <View
        style={styles.goldTop}
        accessible
        accessibilityLabel={t('credits.weekLabel', { plan, n: left, max, when: countdown })}
      >
        <View style={styles.goldLeft}>
          {tab ? (
            <View style={styles.labelRow}>
              <Text style={styles.label}>{upper(t('credits.thisWeek'))}</Text>
              <PlanTag label={plan} />
            </View>
          ) : (
            <Text style={styles.label}>{upper(`${plan} · ${t('credits.thisWeek')}`)}</Text>
          )}
          {/* Text bileşeni iç içe kullanımda varsayılan gövde stilini taşır; ölçüler her parçada. */}
          <Text style={[styles.goldNumber, tab ? styles.goldNumberTab : styles.goldNumberPaywall]}>
            <Text
              style={[styles.goldNumber, tab ? styles.goldNumberTab : styles.goldNumberPaywall, styles.goldLeftCount]}
            >
              {left}
            </Text>
            <Text style={[styles.goldNumber, styles.goldMax, tab ? styles.goldMaxTab : styles.goldMaxPaywall]}>
              {' '}
              / {max}
            </Text>
          </Text>
        </View>
        <Text style={styles.refill}>
          {upper(t('credits.refillsIn'))}
          {'\n'}
          <Text style={[styles.refill, styles.refillValue]}>{countdown}</Text>
        </Text>
      </View>
      <SegmentBar value={left} max={max} />
      {tab ? (
        <View style={styles.footer}>
          <View style={styles.packRow}>
            <Text style={styles.packLabel}>{t('credits.packCredits')}</Text>
            <Icon name="bolt" size={12} color={colors.lime} filled />
            <Text style={styles.packValue}>{packCredits}</Text>
          </View>
          <ManagePlanLink />
        </View>
      ) : (
        <ManagePlanLink />
      )}
    </View>
  );
}

/**
 * "Manage plan →". GEÇİCİ: 09e Aboneliğim (Faz 6) gelene kadar mağazanın abonelik sayfası.
 */
function ManagePlanLink() {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={() => void WebBrowser.openBrowserAsync(links.manageSubscriptions)}
      accessibilityRole="link"
      hitSlop={10}
      style={styles.manage}
    >
      {({ pressed }) => (
        <Text style={[styles.manageText, pressed && styles.pressedText]}>{t('credits.managePlan')}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  freeCard: { padding: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  freeLeft: { gap: 6 },
  label: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.3, color: colors.textMuted },
  freeValue: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  freeNumber: { fontFamily: fonts.heading, fontSize: 48, lineHeight: 52, color: colors.lime },
  freePlan: {
    fontFamily: fonts.label,
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 0.96,
    color: '#6E6E74',
    textAlign: 'right',
  },
  goldTab: { padding: 18, gap: 14 },
  goldPaywall: { padding: 16, borderRadius: 18, gap: 12 },
  goldTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  goldLeft: { gap: 6 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  goldNumber: { fontFamily: fonts.heading },
  goldNumberTab: { fontSize: 44, lineHeight: 48 },
  goldNumberPaywall: { fontSize: 30, lineHeight: 33 },
  goldLeftCount: { color: colors.lime },
  goldMax: { color: colors.textMuted },
  goldMaxTab: { fontSize: 22 },
  goldMaxPaywall: { fontSize: 18 },
  refill: { fontFamily: fonts.label, fontSize: 13, lineHeight: 17, color: colors.textMuted, textAlign: 'right' },
  refillValue: { fontSize: 15, color: colors.text },
  footer: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  packRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  packLabel: { marginRight: 3, fontFamily: fonts.body, fontSize: 13, lineHeight: 17, color: colors.textMuted },
  packValue: { fontFamily: fonts.label, fontSize: 15, lineHeight: 17, color: colors.text },
  manage: { alignSelf: 'flex-start' },
  manageText: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 17, color: colors.textMuted },
  pressedText: { color: colors.text },
});
