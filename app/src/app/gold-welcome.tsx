import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { dateStamp } from '@/lib/shots/format';
import { useSubscription, weeklyCredits } from '@/lib/subscription';
import { colors, fonts } from '@/theme';

/**
 * 08c · Abonelik alındı: eğik lime üye kartı + WELCOME TO GOLD. Gold Max yükseltmesinde
 * aynı ekran Gold Max metinleriyle. START SHOOTING → Keşfet.
 */
export default function GoldWelcomeScreen() {
  const { tier: param } = useLocalSearchParams<{ tier?: string }>();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const subscription = useSubscription();
  const tier = param === 'gold_max' ? 'gold_max' : 'gold';
  const credits = weeklyCredits[tier];
  const plan = t(tier === 'gold_max' ? 'plans.goldMax' : 'plans.gold');
  const since = dateStamp(subscription.since ?? new Date().toISOString());

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 40) }]}>
      <View style={styles.glow} pointerEvents="none" />

      {/* Eğim dış kapta: giriş animasyonu iç kabın transform'unu kullanıyor. */}
      <View style={styles.cardTilt}>
        <Animated.View
          entering={ZoomIn.duration(420).easing(Easing.out(Easing.back(1.6)))}
          style={styles.card}
          accessible
          accessibilityLabel={t('goldWelcome.cardLabel', { plan, n: credits, since })}
        >
          <View style={styles.cardTop}>
            <Text style={styles.logo}>Lumoz</Text>
            <View style={styles.cardTag}>
              <Text style={styles.cardTagText}>{upper(tier === 'gold_max' ? t('plans.maxTag') : t('plans.gold'))}</Text>
            </View>
          </View>
          <View style={styles.cardMiddle}>
            <Text style={styles.cardLabel}>{upper(t('goldWelcome.memberCard'))}</Text>
            <View style={styles.cardValue}>
              <Icon name="bolt" size={30} color={colors.textOnLime} filled />
              <Text style={styles.cardNumber}>{credits}</Text>
              <Text style={styles.cardUnit}>{upper(t('goldWelcome.perWeek'))}</Text>
            </View>
          </View>
          <View style={styles.cardBottom}>
            <Text style={styles.cardSmall}>{upper(t('goldWelcome.since', { date: since }))}</Text>
            <Text style={styles.cardSmall}>✦✦✦</Text>
          </View>
        </Animated.View>
      </View>

      <Animated.View entering={FadeInDown.delay(180).duration(360)} style={styles.texts}>
        <Text style={styles.kicker}>✓ {upper(t('goldWelcome.kicker'))}</Text>
        <Text style={styles.title} accessibilityRole="header">
          {upper(t('goldWelcome.title', { plan }))}
        </Text>
        <Text style={styles.text}>{t('goldWelcome.text', { n: credits })}</Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(260).duration(360)} style={styles.perks}>
        {[t('goldWelcome.perkCredits', { n: credits }), t('goldWelcome.perkLooks'), t('goldWelcome.perkCancel')].map(
          (perk) => (
            <View key={perk} style={styles.perk}>
              <Text style={styles.perkText}>{perk}</Text>
            </View>
          ),
        )}
      </Animated.View>

      <View style={styles.action}>
        <Button
          label={t('goldWelcome.start')}
          height={58}
          trailing={<Icon name="bolt" size={18} color={colors.textOnLime} filled />}
          onPress={() => router.dismissTo('/')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 24, backgroundColor: colors.black },
  glow: {
    position: 'absolute',
    alignSelf: 'center',
    top: 90,
    width: 460,
    height: 460,
    borderRadius: 230,
    experimental_backgroundImage: 'radial-gradient(circle, rgba(212,255,58,0.16) 0%, rgba(212,255,58,0) 62%)',
  },
  cardTilt: { marginTop: 70, alignSelf: 'center', transform: [{ rotate: '-4deg' }] },
  card: {
    width: 220,
    height: 280,
    padding: 18,
    borderRadius: 16,
    backgroundColor: colors.lime,
    justifyContent: 'space-between',
    boxShadow: '0 24px 60px rgba(0,0,0,0.7)',
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { fontFamily: fonts.logo, fontSize: 26, lineHeight: 30, color: colors.textOnLime },
  cardTag: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: colors.black },
  cardTagText: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.3, color: colors.lime },
  cardMiddle: { gap: 4 },
  cardLabel: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56, color: colors.textOnLime },
  cardValue: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardNumber: { fontFamily: fonts.heading, fontSize: 40, lineHeight: 40, color: colors.textOnLime },
  cardUnit: {
    alignSelf: 'flex-end',
    paddingBottom: 4,
    fontFamily: fonts.heading,
    fontSize: 18,
    lineHeight: 20,
    color: colors.textOnLime,
  },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between' },
  cardSmall: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.04, color: colors.textOnLime },
  texts: { marginTop: 44, gap: 10, alignItems: 'center' },
  kicker: { fontFamily: fonts.label, fontSize: 14, lineHeight: 16, letterSpacing: 1.68, color: colors.lime },
  title: { fontFamily: fonts.heading, fontSize: 34, lineHeight: 35, color: colors.text, textAlign: 'center' },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22.5, color: '#B4B4B0', textAlign: 'center' },
  perks: { marginTop: 24, flexDirection: 'row', gap: 8 },
  perk: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
  },
  perkText: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.textSecondary, textAlign: 'center' },
  action: { marginTop: 'auto' },
});
