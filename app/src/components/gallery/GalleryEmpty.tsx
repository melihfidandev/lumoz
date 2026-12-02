import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { colors, fonts } from '@/theme';

/** Polaroid: krem çerçeve, alt kenar kalın, içi boş. */
const POLAROIDS = [
  { left: 6, top: 22, rotate: '-10deg', z: 1 },
  { left: 126, top: 18, rotate: '9deg', z: 1 },
  { left: 66, top: 6, rotate: '-1deg', z: 2 },
] as const;

/** 07-2 · Boş galeri: üç boş polaroid + MAKE YOUR FIRST SHOT. */
export function GalleryEmpty() {
  const { t } = useTranslation();
  return (
    <View style={styles.root}>
      <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {POLAROIDS.map((p, i) => (
          <View
            key={i}
            style={[styles.polaroid, { left: p.left, top: p.top, zIndex: p.z, transform: [{ rotate: p.rotate }] }]}
          >
            <View style={styles.window}>{i === 2 ? <Icon name="camera" size={30} color="#3A3A3F" /> : null}</View>
          </View>
        ))}
      </View>
      <View style={styles.copy}>
        <Text style={styles.title} accessibilityRole="header">
          {upper(t('gallery.emptyTitle'))}
        </Text>
        <Text style={styles.text}>{t('gallery.emptyText')}</Text>
      </View>
      <Button
        label={t('gallery.emptyCta')}
        height={52}
        fontSize={15}
        style={styles.cta}
        trailing={<Icon name="bolt" size={16} color={colors.black} />}
        onPress={() => router.navigate('/')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24, paddingBottom: 120 },
  art: { width: 250, height: 180 },
  polaroid: {
    position: 'absolute',
    width: 118,
    height: 148,
    borderRadius: 12,
    backgroundColor: colors.cream,
    paddingTop: 5,
    paddingHorizontal: 5,
    paddingBottom: 22,
    boxShadow: '0 16px 34px rgba(0,0,0,0.6)',
  },
  window: { flex: 1, borderRadius: 8, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  copy: { gap: 8, alignItems: 'center' },
  title: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 28, letterSpacing: 0.48, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.textMuted, textAlign: 'center' },
  cta: { height: 54 },
});
