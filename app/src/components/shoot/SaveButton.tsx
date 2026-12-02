import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { colors, fonts } from '@/theme';

/** SAVE ↓ (lime) → SAVED ✓ (lime çerçeve, koyu zemin). 06 ve 07b'de aynı. */
export function SaveButton(props: { saved: boolean; busy: boolean; disabled: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  const { saved, busy } = props;
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      accessibilityRole="button"
      accessibilityLabel={t(saved ? 'result.saved' : 'result.save')}
      accessibilityLiveRegion="polite"
      style={({ pressed }) => [styles.save, saved ? styles.saved : styles.idle, pressed && styles.pressed]}
    >
      {busy ? (
        <ActivityIndicator color={colors.black} />
      ) : (
        <>
          <Icon
            name={saved ? 'tickBold' : 'download'}
            size={20}
            strokeWidth={saved ? 2.4 : 2.2}
            color={saved ? colors.lime : colors.black}
          />
          <Text style={[styles.text, { color: saved ? colors.lime : colors.black }]}>
            {upper(t(saved ? 'result.saved' : 'result.save'))}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  save: {
    flex: 1,
    height: 58,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  idle: { backgroundColor: colors.lime },
  saved: { backgroundColor: '#12140C', borderWidth: 1.5, borderColor: colors.lime },
  text: { fontFamily: fonts.heading, fontSize: 16, lineHeight: 19, letterSpacing: 0.64 },
  pressed: { opacity: 0.88 },
});
