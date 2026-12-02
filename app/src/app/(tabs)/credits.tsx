import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors } from '@/theme';

export default function CreditsScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Text variant="title">{t('credits.title')}</Text>
      <Text variant="label">{t('credits.balance')}</Text>
      <Text variant="display" color={colors.lime}>
        0
      </Text>
    </Screen>
  );
}
