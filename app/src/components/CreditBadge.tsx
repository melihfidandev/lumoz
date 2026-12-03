import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, fonts, space } from '@/theme';

/**
 * Üst bardaki kredi rozeti (şimşek + sayı). Basınca 08b paywall açılır (KARARLAR §5).
 * Bakiye henüz yüklenmediyse (`undefined`) yanıltıcı bir 0 yerine çizgi gösterir.
 */
export function CreditBadge({ balance }: { balance: number | undefined }) {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={() => router.push('/paywall')}
      accessibilityRole="button"
      accessibilityLabel={t('credits.badgeLabel', { count: balance ?? 0 })}
      style={({ pressed }) => [styles.badge, pressed && styles.pressed]}
    >
      <Icon name="bolt" size={16} color={colors.lime} />
      <Text style={styles.value}>{balance ?? '–'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
  },
  pressed: { backgroundColor: colors.surfaceRaised },
  value: { fontFamily: fonts.label, fontSize: 17, lineHeight: 20, color: colors.text },
});
