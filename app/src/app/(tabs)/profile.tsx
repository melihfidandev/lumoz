import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { DevToolsSection } from '@/components/dev/DevToolsSection';
import { Icon } from '@/components/ui/Icon';
import { ListGroup, ListRow } from '@/components/ui/ListRow';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { currentLanguage, languages } from '@/i18n';
import { colors } from '@/theme';

export default function ProfileScreen() {
  const { t } = useTranslation();
  const current = languages[currentLanguage()].label;

  return (
    <Screen>
      <Text variant="title">{t('profile.guest')}</Text>

      <Text variant="label">{t('profile.account')}</Text>
      <ListGroup>
        <ListRow
          label={t('profile.language')}
          value={current}
          icon={<Icon name="globe" size={20} strokeWidth={1.8} color={colors.textMuted} />}
          onPress={() => router.push('/language')}
          last
        />
      </ListGroup>

      {__DEV__ ? <DevToolsSection /> : null}
    </Screen>
  );
}
