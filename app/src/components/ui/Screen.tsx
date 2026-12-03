import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, size, space } from '@/theme';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  /** Bölümler arası boşluk; tasarımda ekrana göre 16 ya da 18. */
  gap?: number;
};

/**
 * Sekme ekranlarının ortak kabı: koyu zemin, güvenli alan, alt bar için boşluk.
 * Tasarımdaki 60px üst boşluk durum çubuğunu da içeriyor; telefonda karşılığı güvenli alan.
 */
export function Screen({ children, scroll = true, gap = space.lg }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const padding = {
    paddingTop: insets.top,
    gap,
    paddingBottom: insets.bottom + size.tabBarHeight + space.xxxl * 2,
  };
  if (!scroll) return <View style={[styles.root, styles.content, padding]}>{children}</View>;
  return (
    // "handled": ekrandaki panellerde (09b) klavye açıkken düğmeye ilk dokunuş yutulmasın;
    // React dokunuş olayları Modal'dan da bu ScrollView'a kabarcıklanır.
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, padding]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  content: { paddingHorizontal: space.xl },
});
