import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, fonts } from '@/theme';

type CostTagProps = {
  cost: number;
  /** card = kart altı (gri Tiny5 14) · button = "Try it · ⚡10" düğmesinin içi. */
  tone?: 'card' | 'button';
};

/** Şimşek + kesin kredi maliyeti. */
export function CostTag({ cost, tone = 'card' }: CostTagProps) {
  const { t } = useTranslation();
  const card = tone === 'card';
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={t('effect.costLabel', { n: cost })}
    >
      <Icon name="bolt" size={12} color={colors.lime} filled />
      <Text style={card ? styles.card : styles.button}>{cost}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  card: { fontFamily: fonts.label, fontSize: 14, lineHeight: 16, color: colors.textMuted },
  button: { fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 16, color: colors.text },
});
