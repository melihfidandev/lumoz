import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, radius, size, space } from '@/theme';

/** Profil'deki gruplanmış satırların kabı (ACCOUNT, SUPPORT). */
export function ListGroup({ children }: { children: ReactNode }) {
  return <View style={styles.group}>{children}</View>;
}

type ListRowProps = {
  label: string;
  onPress: () => void;
  value?: string;
  icon?: ReactNode;
  /** Seçim listelerinde: ok yerine lime onay işareti. */
  selected?: boolean;
  /** Anahtarlı satır: satır bütünüyle "switch" olarak okunur (anahtar `trailing`'de, dokunuşsuz). */
  checked?: boolean;
  /** Ok yerine özel öğe (↗, anahtar). */
  trailing?: ReactNode;
  /** İşlem sürüyor: ok yerine dönen gösterge, satır basılamaz. */
  busy?: boolean;
  last?: boolean;
};

export function ListRow({
  label,
  onPress,
  value,
  icon,
  selected,
  checked,
  trailing,
  busy = false,
  last = false,
}: ListRowProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      accessibilityRole={checked === undefined ? 'button' : 'switch'}
      accessibilityState={checked !== undefined ? { checked } : selected === undefined ? { busy } : { selected }}
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && styles.pressed]}
    >
      <View style={styles.left}>
        {icon}
        <Text>{label}</Text>
      </View>
      <View style={styles.right}>
        {value ? <Text variant="bodySmall">{value}</Text> : null}
        {busy ? (
          <ActivityIndicator size="small" color={colors.textMuted} />
        ) : trailing ? (
          trailing
        ) : selected === undefined ? (
          <Icon name="chevronRight" size={18} color={colors.textMuted} />
        ) : selected ? (
          <Icon name="check" size={20} strokeWidth={2.4} color={colors.lime} />
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: {
    borderRadius: radius.row,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    height: size.rowHeight,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  pressed: { backgroundColor: colors.surfaceRaised },
  left: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
