import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/Icon';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { type CreditEntry, HISTORY_DAYS, useCreditHistory } from '@/data/creditHistory';
import { upper } from '@/i18n';
import { historyTime, signedAmount } from '@/lib/credits/format';
import { localized } from '@/lib/localized';
import { useNow } from '@/lib/useNow';
import { colors, fonts } from '@/theme';

/** 08 HISTORY: son 30 günün kredi hareketleri (defter). */
export function CreditHistory() {
  const { t } = useTranslation();
  const history = useCreditHistory();
  const now = useNow(60_000);

  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <Text style={styles.title} accessibilityRole="header">
          {upper(t('credits.history'))}
        </Text>
        <Text style={styles.range}>{upper(t('credits.lastDays', { n: HISTORY_DAYS }))}</Text>
      </View>
      {history.data && history.data.length > 0 ? (
        <View style={styles.card}>
          {history.data.map((entry, i) => (
            <HistoryRow key={entry.id} entry={entry} now={now} last={i === history.data.length - 1} />
          ))}
        </View>
      ) : history.data ? (
        <View style={[styles.card, styles.message]}>
          <Text style={styles.messageTitle}>{t('credits.historyEmptyTitle')}</Text>
          <Text style={styles.messageText}>{t('credits.historyEmptyText')}</Text>
        </View>
      ) : history.isError ? (
        <View style={[styles.card, styles.message]}>
          <Text style={styles.messageTitle}>{t('credits.historyErrorTitle')}</Text>
          <Pressable onPress={() => void history.refetch()} accessibilityRole="button" hitSlop={8}>
            {({ pressed }) => <Text style={[styles.retry, pressed && styles.retryPressed]}>{t('explore.retry')}</Text>}
          </Pressable>
        </View>
      ) : (
        <Skeleton height={180} radius={18} />
      )}
    </View>
  );
}

type RowLook = { icon: IconName; filled: boolean; accent: boolean; title: string };

function useRowLook(entry: CreditEntry): RowLook {
  const { t, i18n } = useTranslation();
  const positive = entry.amount > 0;
  switch (entry.reason) {
    case 'generation_charge':
      return {
        icon: 'camera',
        filled: false,
        accent: false,
        title: localized(entry.effectName, i18n.language) || t('credits.reason.look'),
      };
    case 'generation_refund':
      return { icon: 'refund', filled: false, accent: true, title: t('credits.reason.refund') };
    case 'pack_purchase':
      return { icon: 'pack', filled: false, accent: true, title: t('credits.reason.pack') };
    case 'subscription_grant':
      return {
        icon: 'bolt',
        filled: true,
        accent: true,
        title: t(entry.planTier === 'gold_max' ? 'credits.reason.refillMax' : 'credits.reason.refill'),
      };
    case 'subscription_expire':
      return { icon: 'bolt', filled: false, accent: false, title: t('credits.reason.expire') };
    case 'code_redeem':
      return { icon: 'check', filled: false, accent: true, title: t('credits.reason.code') };
    case 'store_refund':
      return { icon: 'refund', filled: false, accent: false, title: t('credits.reason.storeRefund') };
    case 'admin_adjust':
      return { icon: 'bolt', filled: positive, accent: positive, title: t('credits.reason.adjust') };
  }
}

function HistoryRow({ entry, now, last }: { entry: CreditEntry; now: number; last: boolean }) {
  const { t, i18n } = useTranslation();
  const look = useRowLook(entry);
  const tint = look.accent ? colors.lime : colors.textMuted;
  const when = historyTime(entry.createdAt, t, i18n.language, now);
  const amount = signedAmount(entry.amount);
  return (
    <View
      style={[styles.row, !last && styles.rowBorder]}
      accessible
      accessibilityLabel={`${look.title}, ${when}, ${amount}`}
    >
      <View style={styles.iconBox}>
        <Icon name={look.icon} size={18} color={tint} filled={look.filled} />
      </View>
      <View style={styles.rowTexts}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {look.title}
        </Text>
        <Text style={styles.rowTime}>{when}</Text>
      </View>
      <Text style={[styles.amount, { color: entry.amount > 0 ? colors.lime : colors.textMuted }]}>{amount}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { marginTop: 4, gap: 16 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  title: { fontFamily: fonts.label, fontSize: 14, lineHeight: 16, letterSpacing: 1.68, color: colors.textMuted },
  range: { fontFamily: fonts.label, fontSize: 12, lineHeight: 14, letterSpacing: 1.2, color: '#6E6E74' },
  card: { borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  row: { height: 60, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.black,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTexts: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: fonts.bodyMedium, fontSize: 14.5, lineHeight: 18, color: colors.text },
  rowTime: { fontFamily: fonts.body, fontSize: 12, lineHeight: 15, color: '#6E6E74' },
  amount: { fontFamily: fonts.label, fontSize: 16, lineHeight: 18 },
  message: { paddingVertical: 22, paddingHorizontal: 16, alignItems: 'center', gap: 4 },
  messageTitle: { fontFamily: fonts.bodyMedium, fontSize: 14.5, lineHeight: 18, color: colors.text },
  messageText: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: colors.textMuted, textAlign: 'center' },
  retry: { marginTop: 6, fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 17, color: colors.lime },
  retryPressed: { opacity: 0.7 },
});
