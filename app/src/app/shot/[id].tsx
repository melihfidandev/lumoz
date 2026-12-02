import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadError } from '@/components/effects/LoadError';
import { FailureView } from '@/components/shoot/FailureView';
import { ProcessingView } from '@/components/shoot/ProcessingView';
import { ResultView } from '@/components/shoot/ResultView';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { useCatalog } from '@/data/effects';
import { isActive, useGeneration } from '@/data/generation';
import { colors, space } from '@/theme';

/** Tek çekimin yaşamı: 05 işleniyor → 06 sonuç ya da 05b/05c başarısız. Galeri de buraya açar. */
export default function ShotScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: generation, isError, refetch } = useGeneration(id);
  const { catalog } = useCatalog();
  const effect = generation ? catalog?.byId(generation.effect_id) : undefined;

  if (!generation) return <Placeholder error={isError} onRetry={() => void refetch()} />;
  if (isActive(generation)) return <ProcessingView generation={generation} effect={effect} />;
  if (generation.status === 'failed') return <FailureView generation={generation} effect={effect} />;
  return <ResultView generation={generation} effect={effect} catalog={catalog} />;
}

function Placeholder({ error, onRetry }: { error: boolean; onRetry: () => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <IconButton icon="close" onPress={() => router.back()} accessibilityLabel={t('common.close')} />
      <View style={styles.center}>{error ? <LoadError onRetry={onRetry} /> : <Skeleton height={392} radius={20} />}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black, paddingHorizontal: space.xl, gap: 16 },
  center: { flex: 1, justifyContent: 'center', paddingBottom: 80 },
});
