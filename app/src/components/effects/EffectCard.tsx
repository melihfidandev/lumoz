import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { Effect } from '@/data/effects';
import { upper } from '@/i18n';
import { localized } from '@/lib/localized';
import { colors, fonts } from '@/theme';

import { CostTag } from './CostTag';
import { EffectImage } from './EffectImage';

export type CardBadge = 'hot' | 'new' | null;

type EffectCardProps = {
  effect: Effect;
  saved: boolean;
  onToggleSaved: (effect: Effect, save: boolean) => void;
  badge?: CardBadge;
  /** Izgara: 170 · yana kayan sıra: 172 (genişlik 138). */
  imageHeight: number;
  width?: number;
  /** Varsayılan: efekt detayını aç. New shot paneli önce kendini kapatır. */
  onPress?: () => void;
};

/** Efekt kartı: kapak, HOT/NEW rozeti, kalp, ad ve maliyet. Basınca efekt detayı (03). */
export function EffectCard({
  effect,
  saved,
  onToggleSaved,
  badge = null,
  imageHeight,
  width,
  onPress,
}: EffectCardProps) {
  const { t, i18n } = useTranslation();
  const name = localized(effect.name, i18n.language);

  return (
    // Kalp, kartın içinde değil yanında: iç içe olsa ekran okuyucu kalbi ayrı düğme olarak göremez.
    <View style={width !== undefined ? { width } : undefined}>
      <Pressable
        onPress={onPress ?? (() => router.push({ pathname: '/effect/[slug]', params: { slug: effect.slug } }))}
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${t('effect.costLabel', { n: effect.cost })}`}
        style={({ pressed }) => [styles.body, pressed && styles.pressed]}
      >
        <EffectImage path={effect.cover_path} style={[styles.image, { height: imageHeight }]}>
          {badge ? (
            <View style={[styles.badge, badge === 'hot' ? styles.hot : styles.new]}>
              <Text style={[styles.badgeText, { color: badge === 'hot' ? colors.lime : colors.black }]}>
                {upper(t(badge === 'hot' ? 'effect.hot' : 'effect.new'))}
              </Text>
            </View>
          ) : null}
        </EffectImage>
        <View style={styles.meta}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <CostTag cost={effect.cost} />
        </View>
      </Pressable>
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onToggleSaved(effect, !saved);
        }}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={`${t(saved ? 'effect.unsave' : 'effect.save')}: ${name}`}
        accessibilityState={{ selected: saved }}
        style={styles.heart}
      >
        <Icon name="heart" size={16} color={saved ? colors.orange : colors.cream} filled={saved} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: 8 },
  pressed: { opacity: 0.85 },
  image: { borderRadius: 16 },
  badge: { position: 'absolute', top: 10, left: 10, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  hot: { backgroundColor: colors.black },
  new: { backgroundColor: colors.orange },
  badgeText: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15 },
  heart: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(11,11,12,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { flexShrink: 1, fontFamily: fonts.headingSemiBold, fontSize: 14, lineHeight: 17, color: colors.text },
});
