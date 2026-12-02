import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, space } from '@/theme';

/** "+" düğmesi → New shot paneli (02e / 02e-2). İçerik efekt verisi gelince dolacak. */
export default function NewShotSheet() {
  const { t } = useTranslation();
  return (
    <View style={styles.root}>
      <Text variant="title">{t('newShot.title')}</Text>
      <Text variant="bodySmall">{t('newShot.browseAll')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black, padding: space.xl, gap: space.lg },
});
