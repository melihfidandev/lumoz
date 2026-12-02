import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { colors, fonts } from '@/theme';

type EmptyStateProps = {
  /** Üstteki çizim (ikon kutusu, boş polaroidler…). */
  art: ReactNode;
  title: string;
  text: string;
  /** Altındaki düğme(ler). */
  action?: ReactNode;
  /** Tasarımlarda 20 (arama) ya da 22 (saved). */
  gap?: number;
};

/** Ortalanmış boş/hata durumu: çizim + Tektur başlık + gri açıklama + düğme. */
export function EmptyState({ art, title, text, action, gap = 20 }: EmptyStateProps) {
  return (
    <View style={[styles.root, { gap }]}>
      {art}
      <View style={styles.copy}>
        <Text style={styles.title} accessibilityRole="header">
          {upper(title)}
        </Text>
        <Text style={styles.text}>{text}</Text>
      </View>
      {action}
    </View>
  );
}

/** 72px ikon kutusu (arama sonuç yok, bağlantı hatası). */
export function EmptyIcon({ children }: { children: ReactNode }) {
  return <View style={styles.iconBox}>{children}</View>;
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  copy: { gap: 8, alignItems: 'center' },
  title: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: 0.44,
    color: colors.text,
    textAlign: 'center',
  },
  text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.textMuted, textAlign: 'center' },
  iconBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
