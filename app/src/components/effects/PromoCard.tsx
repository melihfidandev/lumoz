import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { Effect } from '@/data/effects';
import { upper } from '@/i18n';
import { localized } from '@/lib/localized';
import { colors, fonts } from '@/theme';

import { EffectImage } from './EffectImage';

type PromoCardProps = {
  effect: Effect;
  /** Üst satır: MOST POPULAR · THIS WEEK / MOST USED · 7 SHOTS / LAST USED · 2 DAYS AGO… */
  kicker: string;
  actionLabel: string;
  actionIcon: IconName;
  onPress: () => void;
};

/**
 * Lime öne çıkan kart (küçük): liste ekranlarının (02b–d) ve New shot panelinin (02e) üstünde.
 * Kartın tamamı basılabilir; içteki siyah düğme görsel ipucu.
 */
export function PromoCard({ effect, kicker, actionLabel, actionIcon, onPress }: PromoCardProps) {
  const { i18n } = useTranslation();
  const name = localized(effect.name, i18n.language);
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${kicker}. ${name}. ${actionLabel}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <EffectImage path={effect.cover_path} style={styles.thumb} />
      <View style={styles.body}>
        <Text style={styles.kicker}>{upper(kicker)}</Text>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        <View style={styles.action}>
          <Icon name={actionIcon} size={14} strokeWidth={2.4} color={colors.text} />
          <Text style={styles.actionText}>{actionLabel}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.lime,
  },
  pressed: { opacity: 0.9 },
  thumb: { width: 74, height: 92, borderRadius: 12 },
  body: { flex: 1, gap: 6 },
  kicker: { fontFamily: fonts.label, fontSize: 12, lineHeight: 14, letterSpacing: 1.44, color: colors.textOnLime },
  name: { fontFamily: fonts.heading, fontSize: 20, lineHeight: 22, color: colors.textOnLime },
  action: {
    alignSelf: 'flex-start',
    marginTop: 2,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: colors.black,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionText: { fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 16, color: colors.text },
});
