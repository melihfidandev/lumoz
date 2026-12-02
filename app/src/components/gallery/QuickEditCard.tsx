import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { pickFromLibrary } from '@/lib/shoot/pick';
import { colors, fonts } from '@/theme';

/** 07 · Galerinin başında: telefondaki bir fotoğrafı AI'sız düzenle (hızlı düzenleme). */
export function QuickEditCard() {
  const { t } = useTranslation();
  const open = async () => {
    Haptics.selectionAsync();
    const photo = await pickFromLibrary();
    if (!photo) return;
    router.push({
      pathname: '/quick-edit',
      params: { uri: photo.uri, width: String(photo.width), height: String(photo.height) },
    });
  };
  return (
    <Pressable
      onPress={() => void open()}
      accessibilityRole="button"
      accessibilityLabel={`${t('gallery.quickEditTitle')}. ${t('gallery.quickEditText')}`}
      style={({ pressed }) => [styles.root, pressed && styles.pressed]}
    >
      <View style={styles.iconBox}>
        <Icon name="sliders" size={20} color={colors.lime} />
      </View>
      <View style={styles.copy}>
        <Text style={styles.title}>{t('gallery.quickEditTitle')}</Text>
        <Text style={styles.text} numberOfLines={1}>
          {t('gallery.quickEditText')}
        </Text>
      </View>
      <Icon name="chevronRight" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    height: 64,
    paddingLeft: 12,
    paddingRight: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pressed: { opacity: 0.85 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 19, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 16, color: colors.textMuted },
});
