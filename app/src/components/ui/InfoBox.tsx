import { StyleSheet, View, type ViewProps } from 'react-native';

import { Icon, type IconName } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, fonts } from '@/theme';

type InfoBoxProps = Pick<ViewProps, 'style'> & {
  icon: IconName;
  iconSize?: number;
  text: string;
};

/** Lime ikonlu, tek cümlelik bilgi kutusu (05 İşleniyor, 03 ve 04 efekt ipucu). */
export function InfoBox({ icon, iconSize = 20, text, style }: InfoBoxProps) {
  return (
    <View style={[styles.box, style]}>
      <Icon name={icon} size={iconSize} color={colors.lime} />
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  text: { flex: 1, fontFamily: fonts.body, fontSize: 13, lineHeight: 18.2, color: colors.textSecondary },
});
