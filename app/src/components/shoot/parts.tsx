import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { EffectImage } from '@/components/effects/EffectImage';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useCreditBalance } from '@/data/balance';
import type { Effect } from '@/data/effects';
import { upper } from '@/i18n';
import { localized } from '@/lib/localized';
import { colors, fonts } from '@/theme';

/** Çekim ekranlarının sağ üstündeki bakiye (basılmaz; 44 yükseklik, Tiny5 16). */
export function BalancePill() {
  const { t } = useTranslation();
  const { data } = useCreditBalance();
  return (
    <View style={styles.pill} accessible accessibilityLabel={t('credits.balanceLabel', { n: data?.total ?? 0 })}>
      <Icon name="bolt" size={14} color={colors.lime} />
      <Text style={styles.pillText}>{data?.total ?? '–'}</Text>
    </View>
  );
}

/** "SELECTED LOOK · Pocket Flash" satırı (04, 04b). */
export function SelectedLook({ effect }: { effect: Effect }) {
  const { t, i18n } = useTranslation();
  return (
    <View style={styles.look}>
      <EffectImage path={effect.cover_path} style={styles.lookThumb} />
      <View style={styles.lookText}>
        <Text style={styles.lookLabel}>{upper(t('shoot.selectedLook'))}</Text>
        <Text style={styles.lookName} numberOfLines={1}>
          {localized(effect.name, i18n.language)}
        </Text>
      </View>
    </View>
  );
}

/** Dört köşe çerçeve işareti (vizör). */
export function CornerBrackets({
  color,
  inset,
  size,
  width = 2,
}: {
  color: string;
  inset: number;
  size: number;
  width?: number;
}) {
  const base = { position: 'absolute' as const, width: size, height: size, borderColor: color };
  return (
    <>
      <View
        pointerEvents="none"
        style={[base, { left: inset, top: inset, borderLeftWidth: width, borderTopWidth: width }]}
      />
      <View
        pointerEvents="none"
        style={[base, { right: inset, top: inset, borderRightWidth: width, borderTopWidth: width }]}
      />
      <View
        pointerEvents="none"
        style={[base, { left: inset, bottom: inset, borderLeftWidth: width, borderBottomWidth: width }]}
      />
      <View
        pointerEvents="none"
        style={[base, { right: inset, bottom: inset, borderRightWidth: width, borderBottomWidth: width }]}
      />
    </>
  );
}

type GenerateButtonProps = {
  cost: number;
  onPress: () => void;
  /** Fotoğraf yokken pasif (gri). Kredi yokken AKTİF kalır: basınca 04c açılır. */
  disabled: boolean;
  busy: boolean;
};

/** 68px GENERATE düğmesi + sağında siyah maliyet kutusu. */
export function GenerateButton({ cost, onPress, disabled, busy }: GenerateButtonProps) {
  const { t } = useTranslation();
  const active = !disabled;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityState={{ disabled, busy }}
      accessibilityLabel={
        disabled ? t('shoot.generateDisabledLabel', { n: cost }) : t('shoot.generateLabel', { n: cost })
      }
      style={({ pressed }) => [
        styles.generate,
        active ? styles.generateOn : styles.generateOff,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.generateText, { color: active ? colors.textOnLime : '#5A5A60' }]}>
        {upper(t('shoot.generate'))}
      </Text>
      <View style={styles.costBox}>
        {busy ? (
          <ActivityIndicator color={colors.lime} />
        ) : (
          <>
            <Icon name="bolt" size={18} filled color={active ? colors.lime : '#5A5A60'} />
            <Text style={[styles.costText, { color: active ? colors.lime : '#5A5A60' }]}>{cost}</Text>
          </>
        )}
      </View>
    </Pressable>
  );
}

/** "Film sıkıştı" ve galeri işleniyor kartındaki 3px yatay tarama çizgileri. */
export function Stripes({ color = '#1A1A1D', count = 60 }: { color?: string; count?: number }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.stripe, { top: i * 6 + 3, backgroundColor: color }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stripe: { position: 'absolute', left: 0, right: 0, height: 3 },
  pill: {
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pillText: { fontFamily: fonts.label, fontSize: 16, lineHeight: 19, color: colors.text },
  look: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  lookThumb: { width: 44, height: 44, borderRadius: 10 },
  lookText: { flex: 1, gap: 2 },
  lookLabel: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.3, color: colors.textMuted },
  lookName: { fontFamily: fonts.headingSemiBold, fontSize: 15, lineHeight: 18, color: colors.text },
  generate: {
    height: 68,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  generateOn: { backgroundColor: colors.lime, boxShadow: '0 10px 30px rgba(212,255,58,0.18)' },
  generateOff: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  pressed: { opacity: 0.9 },
  generateText: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 26, letterSpacing: 1.76 },
  costBox: {
    height: 40,
    minWidth: 64,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: colors.black,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  costText: { fontFamily: fonts.label, fontSize: 20, lineHeight: 22 },
});
