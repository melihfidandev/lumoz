import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { Effect } from '@/data/effects';
import { upper } from '@/i18n';
import { colors, fonts } from '@/theme';

import { EffectImage } from './EffectImage';

/** 02c-2: iki eğik, kesik çizgili boş kart + ortada turuncu kalp kutusu. */
export function SavedEmptyArt() {
  return (
    <View style={art.root} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[art.slot, { transform: [{ rotate: '-6deg' }] }]}>
        <Icon name="heart" size={28} color={art.slot.borderColor} />
      </View>
      <View style={[art.slot, { transform: [{ rotate: '5deg' }] }]}>
        <Icon name="heart" size={28} color={art.slot.borderColor} />
      </View>
      <View style={art.center}>
        <View style={art.heartBox}>
          <Icon name="heart" size={30} color={colors.orange} filled />
        </View>
      </View>
    </View>
  );
}

type SavedEmptyRowProps = {
  /** Arkadaki iki küçük kapak (trending'in ilk ikisi). */
  previews: Effect[];
  onPress: () => void;
};

/** 02-2: Keşfet'te Saved bölümü boşken çıkan satır. Basınca tüm görünümler. */
export function SavedEmptyRow({ previews, onPress }: SavedEmptyRowProps) {
  const { t } = useTranslation();
  const [first, second] = previews;
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${t('explore.savedEmptyTitle')}. ${t('explore.savedEmptyText')}`}
      style={({ pressed }) => [row.root, pressed && row.pressed]}
    >
      <View style={row.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <EffectImage path={first?.cover_path ?? null} style={[row.mini, row.miniLeft]} />
        <EffectImage path={second?.cover_path ?? null} style={[row.mini, row.miniRight]} />
        <View style={row.heart}>
          <Icon name="heart" size={15} color={colors.orange} filled />
        </View>
      </View>
      <View style={row.copy}>
        <Text style={row.title}>{upper(t('explore.savedEmptyTitle'))}</Text>
        <Text style={row.text}>{t('explore.savedEmptyText')}</Text>
      </View>
      <Icon name="chevronRight" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const DASHED = '#2F2F34';

const art = StyleSheet.create({
  root: { flexDirection: 'row', gap: 10 },
  slot: {
    width: 112,
    height: 140,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: DASHED,
    backgroundColor: '#111113',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  heartBox: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 12px 30px rgba(0,0,0,0.6)',
  },
});

const row = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 14,
    paddingLeft: 14,
    paddingRight: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.surfaceRaised },
  art: { width: 74, height: 64 },
  mini: { position: 'absolute', width: 40, height: 52, borderRadius: 9, borderWidth: 2, borderColor: colors.surface },
  miniLeft: { left: 0, top: 6, transform: [{ rotate: '-8deg' }] },
  miniRight: { left: 24, top: 2, transform: [{ rotate: '6deg' }] },
  heart: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: colors.black,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, gap: 4 },
  title: { fontFamily: fonts.heading, fontSize: 15, lineHeight: 18, letterSpacing: 0.3, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textMuted },
});
