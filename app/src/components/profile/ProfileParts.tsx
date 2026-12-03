import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { SegmentBar } from '@/components/credits/parts';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { CreditBalance } from '@/data/balance';
import { upper } from '@/i18n';
import type { Provider } from '@/lib/account';
import { refillCountdown } from '@/lib/credits/format';
import { nextRefill, type Subscription, weeklyCredits } from '@/lib/subscription';
import { useNow } from '@/lib/useNow';
import { colors, fonts } from '@/theme';

/** 09 üst kısım: avatar + ad + plan etiketi. */
export function ProfileHeader({ tier, provider }: { tier: Subscription['tier']; provider: Provider | null }) {
  const { t } = useTranslation();
  const name = provider
    ? t(provider === 'apple' ? 'profile.appleAccount' : 'profile.googleAccount')
    : t('profile.guest');
  const plan = tier === 'free' ? t('credits.freePlan') : `● ${t(tier === 'gold_max' ? 'plans.goldMax' : 'plans.gold')}`;
  return (
    <View style={styles.header}>
      <View style={styles.avatar}>
        <Icon name="user" size={26} color={colors.textMuted} />
      </View>
      <View style={styles.headerTexts}>
        <Text style={styles.name} accessibilityRole="header">
          {name}
        </Text>
        <View style={[styles.planTag, tier !== 'free' && styles.planTagGold]}>
          <Text style={[styles.planTagText, tier !== 'free' && styles.planTagTextGold]}>{upper(plan)}</Text>
        </View>
      </View>
    </View>
  );
}

/** Misafire: "Connect Apple or Google" kartı → 09d. */
export function ConnectCard({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${t('profile.connectTitle')}. ${t('profile.connectText')}`}
      style={({ pressed }) => [styles.connect, pressed && styles.pressed]}
    >
      <View style={styles.connectIcon}>
        <Icon name="cloudUp" size={22} color={colors.textOnLime} />
      </View>
      <View style={styles.connectTexts}>
        <Text style={styles.connectTitle}>{t('profile.connectTitle')}</Text>
        <Text style={styles.connectText}>{t('profile.connectText')}</Text>
      </View>
      <Icon name="chevronRight" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const FREE_SEGMENTS = 6;
const SHOT_COST = 10;

/**
 * 09 bakiye kartı. Ücretsiz: bakiye + kaç çekimlik kredi kaldığı (6 parça, her biri 10 kredi)
 * + GO GOLD. Abone: haftalık kalan / toplam + dolum + BUY EXTRA CREDITS.
 */
export function ProfileBalanceCard({ balance, subscription }: { balance?: CreditBalance; subscription: Subscription }) {
  const { t } = useTranslation();
  const now = useNow(60_000);
  const { tier, renewsAt } = subscription;

  if (tier !== 'free' && renewsAt) {
    const max = weeklyCredits[tier];
    const left = Math.min(balance?.subCredits ?? 0, max);
    const countdown = refillCountdown(nextRefill(renewsAt, now), t, now);
    return (
      <View style={styles.card}>
        <View
          style={styles.cardTop}
          accessible
          accessibilityLabel={t('credits.weekLabel', {
            plan: t(tier === 'gold_max' ? 'plans.goldMax' : 'plans.gold'),
            n: left,
            max,
            when: countdown,
          })}
        >
          <View style={styles.cardLeft}>
            <Text style={styles.label}>{upper(t('credits.thisWeek'))}</Text>
            <Text style={styles.number}>
              <Text style={[styles.number, styles.lime]}>{left}</Text>
              <Text style={[styles.number, styles.max]}> / {max}</Text>
            </Text>
          </View>
          <Text style={styles.refill}>
            {upper(t('credits.refillsIn'))}
            {'\n'}
            <Text style={[styles.refill, styles.refillValue]}>{countdown}</Text>
          </Text>
        </View>
        <SegmentBar value={left} max={max} />
        <Button
          label={t('profile.buyExtra')}
          height={48}
          leading={<Icon name="bolt" size={16} strokeWidth={2.2} color={colors.textOnLime} />}
          onPress={() => router.push('/paywall')}
        />
      </View>
    );
  }

  const total = balance?.total;
  const shots = Math.min(FREE_SEGMENTS, Math.floor((total ?? 0) / SHOT_COST));
  return (
    <View style={styles.card}>
      <View style={styles.cardLeft} accessible accessibilityLabel={t('credits.balanceLabel', { n: total ?? 0 })}>
        <Text style={styles.label}>{upper(t('credits.balance'))}</Text>
        <Text style={[styles.number, styles.lime]}>{total ?? '–'}</Text>
      </View>
      <View style={styles.freeBar}>
        {Array.from({ length: FREE_SEGMENTS }, (_, i) => (
          <View key={i} style={[styles.freeSegment, i < shots && styles.freeSegmentOn]} />
        ))}
      </View>
      <Button
        label={t('noCredits.goGold')}
        height={48}
        leading={<Icon name="bolt" size={16} strokeWidth={2.2} color={colors.textOnLime} />}
        onPress={() => router.push('/paywall')}
      />
    </View>
  );
}

/** Ayrı kartta turuncu "Delete account" satırı → 10c. */
export function DeleteAccountRow({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
    >
      <Icon name="trash" size={18} color={colors.orange} />
      <Text style={styles.deleteText}>{t('profile.deleteAccount')}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: colors.lime,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTexts: { gap: 4, alignItems: 'flex-start' },
  name: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 26, color: colors.text },
  planTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: colors.surfaceMuted },
  planTagGold: { backgroundColor: colors.lime },
  planTagText: {
    fontFamily: fonts.label,
    fontSize: 13,
    lineHeight: 15,
    letterSpacing: 1.04,
    color: colors.textSecondary,
  },
  planTagTextGold: { color: colors.textOnLime },
  connect: {
    minHeight: 76,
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
  pressed: { backgroundColor: colors.surfaceRaised },
  connectIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectTexts: { flex: 1, gap: 4 },
  connectTitle: { fontFamily: fonts.heading, fontSize: 16, lineHeight: 18, color: colors.text },
  connectText: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17, color: colors.textMuted },
  card: {
    padding: 18,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  cardLeft: { gap: 4 },
  label: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.3, color: colors.textMuted },
  number: { fontFamily: fonts.heading, fontSize: 44, lineHeight: 46, color: colors.text },
  lime: { color: colors.lime },
  max: { fontSize: 22, color: colors.textMuted },
  refill: { fontFamily: fonts.label, fontSize: 13, lineHeight: 17, color: colors.textMuted, textAlign: 'right' },
  refillValue: { fontSize: 15, color: colors.text },
  freeBar: { flexDirection: 'row', gap: 4 },
  freeSegment: { flex: 1, height: 8, borderRadius: 2, backgroundColor: colors.borderStrong },
  freeSegmentOn: { backgroundColor: colors.lime },
  delete: {
    height: 54,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  deleteText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: colors.orange },
});
