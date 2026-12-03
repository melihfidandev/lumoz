import * as WebBrowser from 'expo-web-browser';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { links } from '@/lib/links';
import { colors, fonts } from '@/theme';

/** Küçük lime plan etiketi: "GOLD", "MAX". */
export function PlanTag({ label }: { label: string }) {
  return (
    <View style={styles.tag}>
      <Text style={styles.tagText}>{upper(label)}</Text>
    </View>
  );
}

const SEGMENTS = 20;

/** Haftalık kredinin kalanı: 20 parçalı çubuk. */
export function SegmentBar({ value, max }: { value: number; max: number }) {
  const filled = max > 0 ? Math.round((Math.min(value, max) / max) * SEGMENTS) : 0;
  return (
    <View style={styles.bar} accessible={false}>
      {Array.from({ length: SEGMENTS }, (_, i) => (
        <View key={i} style={[styles.segment, i < filled && styles.segmentOn]} />
      ))}
    </View>
  );
}

/** Alt bilgi bağlantıları: (Restore) · Terms · Privacy. */
export function LegalLinks({ onRestore }: { onRestore?: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.links}>
      {onRestore ? <LinkText label={t('credits.restore')} onPress={onRestore} /> : null}
      <LinkText label={t('credits.terms')} onPress={() => void WebBrowser.openBrowserAsync(links.terms)} />
      <LinkText label={t('credits.privacy')} onPress={() => void WebBrowser.openBrowserAsync(links.privacy)} />
    </View>
  );
}

function LinkText({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" hitSlop={10}>
      {({ pressed }) => <Text style={[styles.link, pressed && styles.linkPressed]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, backgroundColor: colors.lime },
  tagText: { fontFamily: fonts.label, fontSize: 11, lineHeight: 13, letterSpacing: 0.88, color: colors.textOnLime },
  bar: { flexDirection: 'row', gap: 3 },
  segment: { flex: 1, height: 8, borderRadius: 2, backgroundColor: colors.borderStrong },
  segmentOn: { backgroundColor: colors.lime },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 18 },
  link: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.textMuted },
  linkPressed: { color: colors.text },
});
