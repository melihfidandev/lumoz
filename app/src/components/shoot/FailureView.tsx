import { Image } from 'expo-image';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import type { Effect } from '@/data/effects';
import { useSignedUrl } from '@/data/generation';
import { upper } from '@/i18n';
import { links } from '@/lib/links';
import { useShootDraft } from '@/lib/shoot/draft';
import type { Generation } from '@/lib/shoot/generate';
import { colors, fonts, space } from '@/theme';

import { BalancePill, CornerBrackets } from './parts';
import { useStartShot } from './useStartShot';

/**
 * 05b · Teknik hata ("Film jammed") / 05c · İçerik filtresi reddi.
 * İkisinde de kredi sunucuda iade edildi (fail_generation).
 */
export function FailureView({ generation, effect }: { generation: Generation; effect: Effect | undefined }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const rejected = generation.error_code === 'content_filtered';
  const { data: originalUrl } = useSignedUrl('originals', generation.input_path);
  const setPhoto = useShootDraft((s) => s.setPhoto);
  const { start, busy, sheets } = useStartShot();

  const chooseAnother = () => {
    setPhoto(null);
    if (effect) router.replace({ pathname: '/shoot/[slug]', params: { slug: effect.slug } });
    else router.back();
  };

  const retry = () => {
    if (!effect || !originalUrl) return;
    start(effect, { uri: originalUrl, width: 0, height: 0, inputPath: generation.input_path });
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, space.xl) }]}>
      <View style={styles.header}>
        <IconButton icon="close" onPress={() => router.back()} accessibilityLabel={t('common.close')} />
        <BalancePill />
      </View>

      <View style={[styles.art, rejected ? styles.artRejected : styles.artJammed]}>
        {rejected ? (
          <>
            {originalUrl ? (
              <Image source={{ uri: originalUrl }} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={40} />
            ) : null}
            <View style={styles.dim} />
            <View style={styles.center}>
              <View style={styles.eyeBox}>
                <Icon name="eyeOff" size={34} color={colors.textMuted} />
              </View>
              <Tag text={t('failure.notAllowed')} />
            </View>
          </>
        ) : (
          <>
            <Stripes />
            <View style={styles.jamBar} />
            <View style={styles.jamBar2} />
            <View style={styles.center}>
              <Text style={styles.sad}>:(</Text>
              <Tag text={t('failure.jammed')} />
            </View>
          </>
        )}
        <CornerBrackets color="#3A3A3F" inset={14} size={18} />
      </View>

      <View style={styles.copy}>
        <Text style={styles.title} accessibilityRole="header">
          {upper(t(rejected ? 'failure.rejectedTitle' : 'failure.errorTitle'))}
        </Text>
        <Text style={styles.text}>{t(rejected ? 'failure.rejectedText' : 'failure.errorText')}</Text>
      </View>

      {generation.refunded_at ? (
        <View style={styles.refund}>
          <View style={styles.refundIcon}>
            <Icon name="refund" size={18} strokeWidth={2.4} color={colors.black} />
          </View>
          <View style={styles.refundText}>
            <Text style={styles.refundTitle}>{t('failure.refunded', { n: generation.cost })}</Text>
            <Text style={styles.refundSub}>{t(rejected ? 'failure.refundRejected' : 'failure.refundError')}</Text>
          </View>
        </View>
      ) : null}

      <View style={styles.actions}>
        {rejected ? (
          <>
            <Button label={t('failure.chooseAnother')} height={58} onPress={chooseAnother} />
            <Button
              variant="text"
              height={48}
              label={`${t('failure.guidelines')} \u2197\ufe0e`}
              onPress={() => void WebBrowser.openBrowserAsync(links.contentGuidelines)}
            />
          </>
        ) : (
          <>
            <Button
              label={busy ? t('failure.retrying') : t('failure.tryAgain')}
              height={58}
              onPress={retry}
              leading={<Icon name="retry" size={20} color={colors.textOnLime} />}
            />
            <Button variant="text" height={48} label={t('failure.choosePhoto')} onPress={chooseAnother} />
          </>
        )}
      </View>
      {sheets}
    </View>
  );
}

function Tag({ text }: { text: string }) {
  return (
    <View style={styles.tag}>
      <Text style={styles.tagText}>{upper(text)}</Text>
    </View>
  );
}

/** Tasarımdaki yatay tarama çizgileri (3px aralıklı). */
function Stripes() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: 60 }, (_, i) => (
        <View key={i} style={[styles.stripe, { top: i * 6 + 3 }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black, paddingHorizontal: space.xl, gap: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  art: {
    flex: 1,
    maxHeight: 300,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  artJammed: { backgroundColor: '#141416' },
  artRejected: { backgroundColor: '#1A1918' },
  stripe: { position: 'absolute', left: 0, right: 0, height: 3, backgroundColor: '#1A1A1D' },
  jamBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 96,
    height: 22,
    experimental_backgroundImage: 'linear-gradient(90deg, #2A2A2E, #4A4A50 40%, #2A2A2E)',
  },
  jamBar2: { position: 'absolute', left: 60, right: 0, top: 168, height: 10, backgroundColor: colors.borderStrong },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(11,11,12,0.35)' },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 10 },
  sad: { fontFamily: fonts.heading, fontSize: 64, lineHeight: 68, color: colors.cream },
  eyeBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: 'rgba(11,11,12,0.85)',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, backgroundColor: colors.black },
  tagText: { fontFamily: fonts.label, fontSize: 14, lineHeight: 16, letterSpacing: 1.68, color: colors.textMuted },
  copy: { gap: 10 },
  title: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 31.5, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22.5, color: '#B4B4B0' },
  refund: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  refundIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refundText: { flex: 1, gap: 2 },
  refundTitle: { fontFamily: fonts.headingSemiBold, fontSize: 15, lineHeight: 18, color: colors.text },
  refundSub: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 16, color: colors.textMuted },
  actions: { marginTop: 'auto', gap: 6 },
});
