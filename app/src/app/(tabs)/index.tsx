import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { CreditBadge } from '@/components/CreditBadge';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useCreditBalance } from '@/data/balance';

export default function ExploreScreen() {
  const { t } = useTranslation();
  const { data: balance } = useCreditBalance();
  return (
    <Screen gap={18}>
      <View style={styles.header}>
        <Text variant="logo">Lumoz</Text>
        <CreditBadge balance={balance?.total} />
      </View>
      <Text variant="label">{t('explore.trending')}</Text>
      <Text variant="label">{t('explore.saved')}</Text>
      <Text variant="label">{t('explore.newLooks')}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
