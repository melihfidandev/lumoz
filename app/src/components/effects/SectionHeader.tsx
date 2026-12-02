import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { colors, fonts } from '@/theme';

type SectionHeaderProps = {
  title: string;
  /** Başlık önündeki 8px kare: lime (Trending, New) · turuncu (Saved). */
  marker: string;
  seeAllLabel?: string;
  onSeeAll?: () => void;
  /** Keşfet'te bölümler arası 6px ek boşluk; panelde yok. */
  spaced?: boolean;
};

/** "■ TRENDING LOOKS ........ SEE ALL" */
export function SectionHeader({ title, marker, seeAllLabel, onSeeAll, spaced = true }: SectionHeaderProps) {
  return (
    <View style={[styles.row, spaced && styles.spaced]}>
      <View style={styles.titleRow} accessibilityRole="header">
        <View style={[styles.marker, { backgroundColor: marker }]} />
        <Text style={styles.title}>{upper(title)}</Text>
      </View>
      {seeAllLabel && onSeeAll ? (
        <Pressable onPress={onSeeAll} hitSlop={10} accessibilityRole="link" accessibilityLabel={`${seeAllLabel}, ${title}`}>
          <Text style={styles.seeAll}>{upper(seeAllLabel)}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  spaced: { marginTop: 6 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  marker: { width: 8, height: 8 },
  title: { fontFamily: fonts.heading, fontSize: 16, lineHeight: 19, letterSpacing: 0.64, color: colors.text },
  seeAll: { fontFamily: fonts.label, fontSize: 14, lineHeight: 17, letterSpacing: 1.12, color: colors.text },
});
