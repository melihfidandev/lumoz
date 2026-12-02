import { Pressable, StyleSheet } from 'react-native';

import { Icon, type IconName } from '@/components/ui/Icon';
import { colors } from '@/theme';

type IconButtonProps = {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  /** Tasarım: üst bar 44 (geri, kalp) · alt bar 58 (selfie). */
  size?: 44 | 58;
  iconSize?: number;
  color?: string;
  filled?: boolean;
  selected?: boolean;
};

/** Kenarlıklı koyu kare düğme (geri, kaydet, kamera). */
export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  size = 44,
  iconSize = 20,
  color = colors.text,
  filled,
  selected,
}: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={selected === undefined ? undefined : { selected }}
      style={({ pressed }) => [
        styles.base,
        { width: size, height: size, borderRadius: size === 44 ? 12 : 16 },
        pressed && styles.pressed,
      ]}
    >
      <Icon name={icon} size={iconSize} color={color} filled={filled} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.surfaceRaised },
});
