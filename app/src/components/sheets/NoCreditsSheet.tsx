import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { BuyCredits } from '@/components/BuyCredits';
import { PurchaseFailedContent } from '@/components/sheets/PurchaseSheets';
import { requestId, usePurchase } from '@/components/store/usePurchase';
import { AlertHeader, AlertSheet, SheetTextButton } from '@/components/ui/AlertSheet';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { refillCountdown } from '@/lib/credits/format';
import { plans } from '@/lib/store';
import { nextRefill, type PlanTier, useIntroEligible, useSubscription, weeklyCredits } from '@/lib/subscription';
import { useNow } from '@/lib/useNow';
import { colors, fonts } from '@/theme';

type NoCreditsSheetProps = {
  open: boolean;
  onClose: () => void;
  cost: number;
  balance: number;
  /** Abonelik kredisi: 0 ise Gold metni "haftalık kredi bitti" olur (04c-2). */
  subCredits: number;
  /** Satın alma bitti: panel kapanır, çağıran üretimi kendiliğinden başlatır (KARARLAR §5). */
  onPurchased: () => void;
};

/**
 * 04c · Kredi bitti. Oluştur'a kredi yetmezken basılınca açılır.
 * 04c-2: abonede GO GOLD yerine dolum kartı · 04c-3: teklif kullanılmışsa "first week" yok.
 * Satın alma hatasında aynı panelin içeriği 10f olur.
 */
export function NoCreditsSheet({ open, onClose, cost, balance, subCredits, onPurchased }: NoCreditsSheetProps) {
  const { t } = useTranslation();
  const { tier, renewsAt } = useSubscription();
  const [introEligible] = useIntroEligible();
  const purchase = usePurchase(() => onPurchased());
  const busy = purchase.pending !== null;

  const close = () => {
    if (busy) return;
    purchase.dismissFailure();
    onClose();
  };

  const subscribed = tier !== 'free' && renewsAt !== null;
  const weeklyUsed = subscribed && subCredits === 0;
  const plan = t(tier === 'gold_max' ? 'plans.goldMax' : 'plans.gold');
  const title = weeklyUsed ? t('noCredits.weeklyTitle') : t('noCredits.title');

  return (
    <AlertSheet open={open} onClose={close} accessibilityLabel={purchase.failed ? t('purchase.failedTitle') : title}>
      {purchase.failed ? (
        <PurchaseFailedContent onRetry={purchase.retry} onClose={purchase.dismissFailure} />
      ) : (
        <>
          <AlertHeader
            icon="bolt"
            iconColor={colors.lime}
            badge={{ text: String(balance), background: colors.cream }}
            title={title}
            text={
              weeklyUsed
                ? t('noCredits.weeklyText', { n: weeklyCredits[tier], plan })
                : t('noCredits.text', { cost, balance })
            }
            titleSize={24}
          />

          {subscribed ? (
            <RefillCard tier={tier} renewsAt={renewsAt} plan={plan} />
          ) : (
            <GoGoldOffer
              introEligible={introEligible}
              busy={purchase.pending?.kind === 'plan'}
              disabled={busy}
              onPress={() => purchase.buy({ kind: 'plan', tier: 'gold' })}
            />
          )}

          <BuyCredits
            disabled={busy}
            pendingId={purchase.pending ? requestId(purchase.pending) : undefined}
            onBuy={(pack) => purchase.buy({ kind: 'pack', pack })}
          />

          <SheetTextButton label={t('common.notNow')} onPress={close} />
        </>
      )}
    </AlertSheet>
  );
}

type GoGoldOfferProps = { introEligible: boolean; busy: boolean; disabled: boolean; onPress: () => void };

/** 04c / 04c-3 · GO GOLD kartı: basınca doğrudan abonelik ödemesi. */
function GoGoldOffer({ introEligible, busy, disabled, onPress }: GoGoldOfferProps) {
  const { t } = useTranslation();
  const gold = plans.gold;
  const intro = introEligible ? gold.introPrice : null;
  const left = intro ? t('noCredits.firstWeek', { price: intro }) : t('noCredits.cancelAnytime');
  const right = intro ? t('noCredits.then', { price: gold.price }) : t('noCredits.perWeek', { price: gold.price });
  const title = t('noCredits.goldCredits', { n: gold.weeklyCredits });
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${t('noCredits.goGold')}. ${title}. ${left}, ${right}`}
      style={({ pressed }) => [styles.gold, pressed && styles.dim]}
    >
      <View style={styles.bestValue}>
        {busy ? (
          <ActivityIndicator size="small" color={colors.lime} />
        ) : (
          <Text style={styles.bestValueText}>{upper(t('noCredits.bestValue'))}</Text>
        )}
      </View>
      <Text style={styles.goldKicker}>{upper(t('noCredits.goGold'))}</Text>
      <Text style={styles.goldTitle}>{title}</Text>
      <View style={styles.goldPrice}>
        <Text style={styles.goldIntro}>{left}</Text>
        <Text style={styles.goldThen}>{right}</Text>
      </View>
    </Pressable>
  );
}

/** 04c-2 · Abonenin dolum kartı: geri sayım + haftalık kredi + dolum günü. */
function RefillCard({ tier, renewsAt, plan }: { tier: PlanTier; renewsAt: string; plan: string }) {
  const { t, i18n } = useTranslation();
  const now = useNow(60_000);
  const at = nextRefill(renewsAt, now);
  const countdown = refillCountdown(at, t, now);
  const day = at.toLocaleDateString(i18n.language, { weekday: 'long' });
  const credits = weeklyCredits[tier];
  return (
    <View
      style={[styles.gold, styles.refill]}
      accessible
      accessibilityLabel={t('noCredits.refillLabel', { plan, when: countdown, n: credits, day })}
    >
      <View style={styles.refillLeft}>
        <Text style={styles.goldKicker}>● {upper(t('noCredits.refillsIn', { plan }))}</Text>
        <Text style={styles.refillCountdown}>{countdown}</Text>
      </View>
      <View style={styles.refillRight}>
        <View style={styles.refillCredits}>
          <Icon name="bolt" size={14} color={colors.textOnLime} filled />
          <Text style={styles.refillNumber}>{credits}</Text>
        </View>
        <Text style={styles.refillDay}>{t('noCredits.onDay', { day })}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gold: { padding: 16, borderRadius: 18, backgroundColor: colors.lime, gap: 10 },
  dim: { opacity: 0.85 },
  bestValue: {
    position: 'absolute',
    right: 14,
    top: 14,
    minWidth: 40,
    alignItems: 'center',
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
  refill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  refillLeft: { gap: 6 },
  refillCountdown: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 32, color: colors.textOnLime },
  refillRight: { alignItems: 'flex-end', gap: 4 },
  refillCredits: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  refillNumber: { fontFamily: fonts.label, fontSize: 18, lineHeight: 20, color: colors.textOnLime },
  refillDay: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 15, color: colors.textOnLime },
});
