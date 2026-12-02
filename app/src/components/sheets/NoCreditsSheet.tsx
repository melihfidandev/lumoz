import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { BuyCredits } from '@/components/BuyCredits';
import { AlertHeader, AlertSheet, SheetTextButton } from '@/components/ui/AlertSheet';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { type CreditPack, goldOffer, purchaseGold, purchasePack } from '@/lib/store';
import { colors, fonts } from '@/theme';

type NoCreditsSheetProps = {
  open: boolean;
  onClose: () => void;
  cost: number;
  balance: number;
  /** Satın alma bitti: panel kapanır, çağıran üretimi kendiliğinden başlatır (KARARLAR §5). */
  onPurchased: () => void;
};

/**
 * 04c · Kredi bitti. Oluştur'a kredi yetmezken basılınca açılır.
 * GEÇİCİ: Gold ve paketler taklit mağazayla alınır; 04c-2 (Gold) ve 04c-3 (ilk hafta
 * indirimi kullanılmış) varyantları Faz 5'te.
 */
export function NoCreditsSheet({ open, onClose, cost, balance, onPurchased }: NoCreditsSheetProps) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);

  const buy = async (purchase: () => Promise<boolean>) => {
    if (busy) return;
    setBusy(true);
    try {
      if (await purchase()) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onPurchased();
      }
    } catch (error) {
      console.warn('[store]', error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertSheet open={open} onClose={onClose} accessibilityLabel={t('noCredits.title')}>
      <AlertHeader
        icon="bolt"
        iconColor={colors.lime}
        badge={{ text: String(balance), background: colors.cream }}
        title={t('noCredits.title')}
        text={t('noCredits.text', { cost, balance })}
        titleSize={24}
      />

      <Pressable
        disabled={busy}
        onPress={() => void buy(purchaseGold)}
        accessibilityRole="button"
        accessibilityLabel={`${t('noCredits.goGold')}. ${t('noCredits.goldCredits', { n: goldOffer.weeklyCredits })}. ${t('noCredits.firstWeek', { price: goldOffer.introPrice })}, ${t('noCredits.then', { price: goldOffer.price })}`}
        style={({ pressed }) => [styles.gold, (pressed || busy) && styles.dim]}
      >
        <View style={styles.bestValue}>
          <Text style={styles.bestValueText}>{upper(t('noCredits.bestValue'))}</Text>
        </View>
        <Text style={styles.goldKicker}>{upper(t('noCredits.goGold'))}</Text>
        <Text style={styles.goldTitle}>{t('noCredits.goldCredits', { n: goldOffer.weeklyCredits })}</Text>
        <View style={styles.goldPrice}>
          <Text style={styles.goldIntro}>{t('noCredits.firstWeek', { price: goldOffer.introPrice })}</Text>
          <Text style={styles.goldThen}>{t('noCredits.then', { price: goldOffer.price })}</Text>
        </View>
      </Pressable>

      <BuyCredits disabled={busy} onBuy={(pack: CreditPack) => void buy(() => purchasePack(pack))} />

      <SheetTextButton label={t('common.notNow')} onPress={onClose} />
    </AlertSheet>
  );
}

const styles = StyleSheet.create({
  gold: { padding: 16, borderRadius: 18, backgroundColor: colors.lime, gap: 10 },
  dim: { opacity: 0.85 },
  bestValue: {
    position: 'absolute',
    right: 14,
    top: 14,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: colors.black,
  },
  bestValueText: { fontFamily: fonts.label, fontSize: 12, lineHeight: 14, letterSpacing: 1.2, color: colors.lime },
  goldKicker: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56, color: colors.textOnLime },
  goldTitle: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 24, color: colors.textOnLime },
  goldPrice: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  goldIntro: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 17, color: colors.textOnLime },
  goldThen: { fontFamily: fonts.heading, fontSize: 15, lineHeight: 18, color: colors.textOnLime },
});
