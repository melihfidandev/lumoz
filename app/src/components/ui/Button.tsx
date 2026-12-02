import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { colors, fonts } from '@/theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  /**
   * primary = lime (BROWSE ALL LOOKS) · secondary = koyu yüzey (CLEAR SEARCH) ·
   * text = zeminsiz gri metin ("Use a photo from library instead", "Choose another photo") ·
   * danger = turuncu yıkıcı işlem (10b DELETE).
   */
  variant?: 'primary' | 'secondary' | 'text' | 'danger';
  /** Tasarımdaki yükseklikler: 48 · 52 · 58. */
  height?: 44 | 48 | 52 | 56 | 58;
  /** Metnin solundaki ikon (TRY AGAIN ↻, SAVE ↓). */
  leading?: ReactNode;
  /** Metnin sağındaki ikon (ok vb.). */
  trailing?: ReactNode;
  stretch?: boolean;
  /** Varsayılan yüksekliğe göre seçilir; panel içindeki ikili düğmeler 15 kullanır. */
  fontSize?: 14 | 15 | 16;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/** Tektur büyük harf düğme. Metin dile duyarlı büyük harfe çevrilir. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  height = 52,
  leading,
  trailing,
  stretch = false,
  fontSize,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const primary = variant === 'primary';
  const onColor = primary || variant === 'danger';
  if (variant === 'text') {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        style={({ pressed }) => [styles.base, { height }, pressed && styles.pressed, style]}
      >
        <Text style={styles.textLabel}>{label}</Text>
        {trailing}
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        styles.base,
        { height, borderRadius: height >= 52 ? 16 : 14, paddingHorizontal: height === 48 ? 20 : 22 },
        primary ? styles.primary : variant === 'danger' ? styles.danger : styles.secondary,
        stretch && styles.stretch,
        pressed && styles.pressed,
        style,
      ]}
    >
      {leading}
      <Text
        style={[
          styles.label,
          { fontSize: fontSize ?? (height <= 48 ? 14 : height === 52 ? 15 : 16) },
          { color: onColor ? colors.textOnLime : colors.text },
        ]}
      >
        {upper(label)}
      </Text>
      {trailing}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primary: { backgroundColor: colors.lime },
  danger: { backgroundColor: colors.orange },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  stretch: { flex: 1 },
  pressed: { opacity: 0.85 },
  label: { fontFamily: fonts.heading, letterSpacing: 0.6 },
  textLabel: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 18, color: colors.textMuted },
});
