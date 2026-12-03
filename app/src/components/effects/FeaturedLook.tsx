import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { Effect } from '@/data/effects';
import { upper, upperName } from '@/i18n';
import { localized } from '@/lib/localized';
import { colors, fonts } from '@/theme';

import { EffectImage } from './EffectImage';

/** Keşfet'in üstündeki büyük lime FEATURED LOOK kartı. */
export function FeaturedLook({ effect }: { effect: Effect }) {
  const { t, i18n } = useTranslation();
  const name = localized(effect.name, i18n.language);
  const tagline = localized(effect.tagline, i18n.language);
  // Tasarımda her kelime ayrı satırda: POCKET / FLASH
  const stackedName = upperName(name).split(' ').join('\n');

  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync();
        router.push({ pathname: '/effect/[slug]', params: { slug: effect.slug } });
      }}
      accessibilityRole="button"
      accessibilityLabel={`${t('explore.featured')}: ${name}. ${tagline.replace(/[.!?]$/, '')}. ${t('explore.tryIt')}, ${t('effect.costLabel', { n: effect.cost })}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.left}>
        <View style={styles.copy}>
          <Text style={styles.kicker}>{upper(t('explore.featured'))}</Text>
          <Text style={styles.name}>{stackedName}</Text>
          <Text style={styles.tagline}>{tagline}</Text>
        </View>
        <View style={styles.button}>
          <Text style={styles.buttonText}>{t('explore.tryIt')} · </Text>
          <View style={styles.cost}>
            <Icon name="bolt" size={12} color={colors.lime} filled />
            <Text style={styles.buttonText}>{effect.cost}</Text>
          </View>
          <Icon name="arrowRight" size={14} strokeWidth={2.4} color={colors.text} />
        </View>
      </View>
      <EffectImage path={effect.cover_path} style={styles.image} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: 14, padding: 16, borderRadius: 20, backgroundColor: colors.lime },
  pressed: { opacity: 0.92 },
  left: { flex: 1, justifyContent: 'space-between', gap: 14 },
  copy: { gap: 8 },
  kicker: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56, color: colors.textOnLime },
  name: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 26.4, color: colors.textOnLime },
  tagline: { marginTop: 2, fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18.75, color: colors.textOnLime },
  button: {
    alignSelf: 'flex-start',
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: colors.black,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cost: { flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: -6 },
  buttonText: { fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 16, color: colors.text },
  image: { width: 118, borderRadius: 12 },
});
