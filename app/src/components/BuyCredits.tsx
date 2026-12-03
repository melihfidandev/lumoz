import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { type CreditPack, creditPacks } from '@/lib/store';
import { colors, fonts } from '@/theme';

type BuyCreditsProps = {
  onBuy: (pack: CreditPack) => void;
  disabled?: boolean;
  /** Ödemesi süren paket: fiyatın yerinde dönen gösterge. */
  pendingId?: string;
  /** Az önce alınan paket: fiyatın yerinde tik (toast yok, geri bildirim düğmede). */
  doneId?: string;
};

/**
 * Standart "BUY CREDITS" bloğu (KARARLAR §3): başlık + tek satır 3 kutu.
 * Basınca doğrudan ödeme açılır; seçili durum yok. Ortadakinde POPULAR.
 */
export function BuyCredits({ onBuy, disabled = false, pendingId, doneId }: BuyCreditsProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <Text style={styles.title}>{upper(t('store.buyCredits'))}</Text>
        <Text style={styles.note}>{t('store.oneTime')}</Text>
      </View>
      <View style={styles.row}>
        {creditPacks.map((pack) => (
          <Pressable
            key={pack.id}
            disabled={disabled}
            onPress={() => {
              Haptics.selectionAsync();
              onBuy(pack);
            }}
            accessibilityRole="button"
            accessibilityLabel={t('store.packLabel', { n: pack.credits, price: pack.price })}
            style={({ pressed }) => [styles.box, (pressed || (disabled && pendingId !== pack.id)) && styles.dim]}
          >
            {pack.popular ? (
              <View style={styles.popular}>
                <Text style={styles.popularText}>{upper(t('store.popular'))}</Text>
              </View>
            ) : null}
            <Text style={styles.count}>{pack.credits}</Text>
            <Text style={styles.unit}>{upper(t('store.credits'))}</Text>
            <View style={styles.price}>
              {pendingId === pack.id ? (
                <ActivityIndicator size="small" color={colors.textOnLime} />
              ) : doneId === pack.id ? (
                <Icon name="check" size={18} strokeWidth={2.6} color={colors.textOnLime} />
              ) : (
                <Text style={styles.priceText}>{pack.price}</Text>
              )}
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 10 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  title: { fontFamily: fonts.label, fontSize: 14, lineHeight: 16, letterSpacing: 1.68, color: colors.textMuted },
  note: { fontFamily: fonts.body, fontSize: 12, lineHeight: 15, color: '#6E6E74' },
  row: { flexDirection: 'row', gap: 8 },
  box: {
    flex: 1,
    paddingTop: 14,
    paddingBottom: 10,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    gap: 4,
  },
  dim: { opacity: 0.7 },
  popular: {
    position: 'absolute',
    top: -9,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    backgroundColor: colors.borderStrong,
  },
  popularText: { fontFamily: fonts.label, fontSize: 10, lineHeight: 12, letterSpacing: 0.8, color: colors.text },
  count: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 26, color: colors.text },
  unit: { fontFamily: fonts.label, fontSize: 12, lineHeight: 14, color: colors.textMuted },
  price: {
    marginTop: 6,
    alignSelf: 'stretch',
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceText: { fontFamily: fonts.heading, fontSize: 13, lineHeight: 16, color: colors.textOnLime },
});
