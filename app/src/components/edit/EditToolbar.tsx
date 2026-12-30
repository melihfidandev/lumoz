import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Icon, type IconName } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import {
  ADJUSTMENT_KEYS,
  type AdjustmentKey,
  type Adjustments,
  formatAdjustment,
  isBipolar,
} from '@/lib/edit/adjustments';
import { colors, fonts, space } from '@/theme';

const ICONS: Record<AdjustmentKey, IconName> = {
  exposure: 'exposure',
  contrast: 'contrast',
  saturation: 'saturation',
  warmth: 'warmth',
  grain: 'grain',
  vignette: 'vignette',
  fade: 'fade',
  glow: 'glow',
};

// Karo çerçevesi boyunca dolan halka (56×56, köşe 15, çizgi kenarın üstünde).
// ±100: üst ortadan başlar, + saat yönü, − ters yön; tam değer = yarım tur.
// 0–100: üst ortadan saat yönünün tersine (sola doğru); tam değer = tam tur.
const RING_CW_TOP = 'M28 1H40A15 15 0 0 1 55 16V40A15 15 0 0 1 40 55H16A15 15 0 0 1 1 40V16A15 15 0 0 1 16 1Z';
const RING_CCW_TOP = 'M28 1H16A15 15 0 0 0 1 16V40A15 15 0 0 0 16 55H40A15 15 0 0 0 55 40V16A15 15 0 0 0 40 1Z';
/** Yolun uzunluğu: 4 × 24 düz + 4 çeyrek daire (r 15). */
const RING_LENGTH = 96 + 4 * ((Math.PI * 15) / 2);

function Ring({ adjustment, value }: { adjustment: AdjustmentKey; value: number }) {
  const bipolar = isBipolar(adjustment);
  const fraction = bipolar ? Math.abs(value) / 200 : value / 100;
  const d = bipolar && value > 0 ? RING_CW_TOP : RING_CCW_TOP;
  return (
    <Svg width={56} height={56} viewBox="0 0 56 56" style={styles.ring} pointerEvents="none">
      <Path
        d={d}
        fill="none"
        stroke={colors.lime}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeDasharray={[fraction * RING_LENGTH, RING_LENGTH]}
      />
    </Svg>
  );
}

type EditToolbarProps = {
  adjustments: Adjustments;
  selected: AdjustmentKey;
  onSelect: (key: AdjustmentKey) => void;
};

/** 06e · Alttaki yana kayan ayar karoları. Değer yazmaz; dolan çerçeve miktarı gösterir. */
export function EditToolbar({ adjustments, selected, onSelect }: EditToolbarProps) {
  const { t } = useTranslation();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.row}
      accessibilityRole="toolbar"
      accessibilityLabel={t('edit.adjustments')}
    >
      {ADJUSTMENT_KEYS.map((key) => {
        const value = adjustments[key] ?? 0;
        const active = key === selected;
        const name = t(`edit.${key}`);
        return (
          <Pressable
            key={key}
            onPress={() => {
              if (active) return;
              Haptics.selectionAsync();
              onSelect(key);
            }}
            accessibilityRole="button"
            accessibilityLabel={value ? `${name}, ${formatAdjustment(key, value)}` : name}
            accessibilityState={{ selected: active }}
            style={styles.tool}
          >
            <View style={[styles.tile, active && styles.tileActive]}>
              <Icon name={ICONS[key]} size={22} color={active ? colors.textOnLime : colors.text} />
              {!active && value !== 0 ? <Ring adjustment={key} value={value} /> : null}
            </View>
            <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
              {upper(name)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Etiket karodan 5'er pt geniş (76 / 66): ilk etiket soldan kesilmesin diye pay bırakılır.
  scroll: { marginTop: 4, marginLeft: -5, marginRight: -space.xl, flexGrow: 0 },
  row: { gap: 6, paddingLeft: 5, paddingRight: space.xl },
  tool: { width: 66, alignItems: 'center', gap: 8 },
  tile: {
    width: 56,
    height: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileActive: { backgroundColor: colors.lime, borderWidth: 0 },
  ring: { position: 'absolute', left: -1, top: -1, overflow: 'visible' },
  label: {
    width: 76,
    textAlign: 'center',
    fontFamily: fonts.label,
    fontSize: 10.5,
    lineHeight: 12,
    letterSpacing: 0.84,
    color: colors.textMuted,
  },
  labelActive: { color: colors.text },
});
