import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ListGroup, ListRow } from '@/components/ui/ListRow';
import { Text } from '@/components/ui/Text';
import { type Language, languages, savedLanguage, setLanguage } from '@/i18n';
import { colors, space } from '@/theme';

const languageCodes = Object.keys(languages).filter((code): code is Language => code in languages);

/** Profil › Language. İlk seçenek telefonun diline uyar. */
export default function LanguageSheet() {
  const { t } = useTranslation();
  const selected = savedLanguage();

  const choose = (code: Language | null) => {
    Haptics.selectionAsync();
    setLanguage(code);
    router.back();
  };

  return (
    <View style={styles.root}>
      <Text variant="title">{t('language.title')}</Text>
      <ListGroup>
        <ListRow label={t('language.system')} selected={selected === null} onPress={() => choose(null)} />
        {languageCodes.map((code, i) => (
          <ListRow
            key={code}
            label={languages[code].label}
            selected={selected === code}
            onPress={() => choose(code)}
            last={i === languageCodes.length - 1}
          />
        ))}
      </ListGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black, padding: space.xl, gap: space.lg },
});
