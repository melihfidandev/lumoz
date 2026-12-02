import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';

export default function GalleryScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <Text variant="title">{t('gallery.title')}</Text>
    </Screen>
  );
}
