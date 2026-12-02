import { StyleSheet, Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { upper } from '@/i18n';
import { colors, fonts } from '@/theme';

type Variant = 'logo' | 'display' | 'title' | 'heading' | 'body' | 'bodySmall' | 'label';

type TextProps = RNTextProps & {
  variant?: Variant;
  color?: string;
};

/**
 * Tek metin bileşeni. Tasarımdaki tipografi buradan gelir.
 * `label` (Tiny5) otomatik olarak dile duyarlı büyük harfe çevrilir.
 */
export function Text({ variant = 'body', color, style, children, ...rest }: TextProps) {
  const content = variant === 'label' && typeof children === 'string' ? upper(children) : children;
  return (
    <RNText style={[styles[variant], color ? { color } : null, style]} {...rest}>
      {content}
    </RNText>
  );
}

const styles = StyleSheet.create({
  logo: { fontFamily: fonts.logo, fontSize: 38, lineHeight: 44, color: colors.text },
  display: { fontFamily: fonts.heading, fontSize: 44, lineHeight: 46, color: colors.text },
  title: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 26, color: colors.text },
  heading: { fontFamily: fonts.heading, fontSize: 16, lineHeight: 18, color: colors.text },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.text },
  bodySmall: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17, color: colors.textMuted },
  label: { fontFamily: fonts.label, fontSize: 14, lineHeight: 16, letterSpacing: 1.7, color: colors.textMuted },
});
