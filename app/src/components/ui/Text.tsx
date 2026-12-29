import { PixelRatio, StyleSheet, Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { upper } from '@/i18n';
import { colors, fonts } from '@/theme';

type Variant = 'logo' | 'display' | 'title' | 'heading' | 'body' | 'bodySmall' | 'label';

type TextProps = RNTextProps & {
  variant?: Variant;
  color?: string;
};

/**
 * İşaretli büyük harflerin (İ Ö Ü Ğ Â) tepesi + satırın alt payı, yazı boyutunun katı olarak
 * (fontların kendi ölçülerinden). iOS yazıyı satırın altına yaslar: satır bundan darsa
 * noktalar satırın üstünde kalır ve kesilir.
 */
const ACCENT_HEIGHT: Partial<Record<string, number>> = {
  [fonts.heading]: 1.21,
  [fonts.headingSemiBold]: 1.21,
  [fonts.headingMedium]: 1.21,
  [fonts.body]: 1.28,
  [fonts.bodyMedium]: 1.28,
  [fonts.bodySemiBold]: 1.28,
  [fonts.label]: 1.25,
};

const px = (...values: (TextStyle['margin'] | undefined)[]): number => {
  const value = values.find((v) => v !== undefined);
  return typeof value === 'number' ? value : 0;
};

/** Eksik yer kadar üst dolgu; aynı miktarda eksi boşluk yerleşimi hiç değiştirmez. */
function accentRoom(style: TextStyle): TextStyle | null {
  const { fontFamily, fontSize, lineHeight } = style;
  const ratio = fontFamily ? ACCENT_HEIGHT[fontFamily] : undefined;
  if (!ratio || !fontSize || !lineHeight || style.height !== undefined) return null;
  const paddingTop = px(style.paddingTop, style.paddingVertical, style.padding);
  const missing = Math.ceil((ratio * fontSize - lineHeight) * PixelRatio.getFontScale() - paddingTop);
  if (missing <= 0) return null;
  return {
    paddingTop: paddingTop + missing,
    marginTop: px(style.marginTop, style.marginVertical, style.margin) - missing,
  };
}

/**
 * Tek metin bileşeni. Tasarımdaki tipografi buradan gelir.
 * `label` (Tiny5) otomatik olarak dile duyarlı büyük harfe çevrilir.
 */
export function Text({ variant = 'body', color, style, children, ...rest }: TextProps) {
  const content = variant === 'label' && typeof children === 'string' ? upper(children) : children;
  const flat: TextStyle = StyleSheet.flatten([styles[variant], color ? { color } : null, style]) ?? {};
  return (
    <RNText style={[flat, accentRoom(flat)]} {...rest}>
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
