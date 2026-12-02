import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { colors, space } from '@/theme';

/** GEÇİCİ (Faz 4'te yazılacak): 06e Edit (Skia). Sonuç ekranındaki düğme buraya gelir. */
export default function EditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <IconButton icon="close" onPress={() => router.back()} accessibilityLabel="Close" />
      <Text variant="label">Faz 4 · Edit · {id.slice(0, 8)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black, paddingHorizontal: space.xl, gap: space.lg },
});
