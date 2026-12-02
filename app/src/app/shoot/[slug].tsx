import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { colors, space } from '@/theme';

/**
 * GEÇİCİ (Faz 2'de yazılacak): fotoğraf seçimi (04) / kamera (04a) → işleniyor (05) → sonuç (06).
 * Faz 1'de efekt detayındaki düğmelerin gideceği yer hazır olsun diye var.
 */
export default function ShootScreen() {
  const { slug, source } = useLocalSearchParams<{ slug: string; source?: string }>();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <IconButton icon="arrowLeft" onPress={() => router.back()} accessibilityLabel="Back" />
      <Text variant="label">Faz 2 · {slug} · {source ?? 'library'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black, paddingHorizontal: space.xl, gap: space.lg },
});
