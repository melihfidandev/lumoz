import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { plans } from '@/lib/store';
import { colors, fonts } from '@/theme';

/** 08 · GO GOLD kartı → 08b paywall. Teklife uygun değilse "first week" yazılmaz. */
export function GoGoldCard({ introEligible, onPress }: { introEligible: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  const gold = plans.gold;
  const title = t('noCredits.goldCredits', { n: gold.weeklyCredits });
  const price =
    introEligible && gold.introPrice
      ? t('credits.goldIntroPrice', { intro: gold.introPrice, price: gold.price })
      : t('credits.goldPrice', { price: gold.price });
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${t('noCredits.goGold')}. ${title}. ${price}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.texts}>
        <Text style={styles.kicker}>{upper(t('noCredits.goGold'))}</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.price}>{price}</Text>
      </View>
      <View style={styles.arrow}>
        <Icon name="arrowRight" size={18} strokeWidth={2.4} color={colors.cream} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.lime,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  pressed: { opacity: 0.85 },
  texts: { flex: 1, gap: 6 },
  kicker: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56, color: colors.textOnLime },
  title: { fontFamily: fonts.heading, fontSize: 20, lineHeight: 22, color: colors.textOnLime },
  price: { fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 16, color: colors.textOnLime },
  arrow: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
