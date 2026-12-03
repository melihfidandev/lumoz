import * as Haptics from 'expo-haptics';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  type SharedValue,
  useAnimatedRef,
  useAnimatedStyle,
  useScrollOffset,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BeforeAfterArt, LookGridArt } from '@/components/onboarding/OnboardingArt';
import { LogoAnchor } from '@/components/system/Splash';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { storage, StorageKeys } from '@/lib/storage';
import { colors, fonts } from '@/theme';

const PAGES = 2;
const DOT_OFF = '#3A3A3F';

/** Onboarding biter (ya da atlanır): kök düzendeki koruma Keşfet'e geçirir. */
function finish() {
  storage.set(StorageKeys.onboardingDone, true);
}

/**
 * 01 / 01b · İlk açılış. İki sayfa yana kaydırılır; logo, SKIP, noktalar ve düğme sabit.
 * Zorunlu giriş yok; anonim oturum arka planda açılır.
 */
export default function OnboardingScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const offset = useScrollOffset(scrollRef);
  const [page, setPage] = useState(0);
  const last = page === PAGES - 1;

  const next = () => {
    if (last) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      finish();
      return;
    }
    scrollRef.current?.scrollTo({ x: width * (page + 1), animated: true });
    setPage(page + 1);
  };

  return (
    <View
      style={[styles.root, { paddingTop: Math.max(insets.top, 20) + 6, paddingBottom: Math.max(insets.bottom, 40) }]}
    >
      <View style={styles.header}>
        <LogoAnchor>
          <Text style={styles.logo}>Lumoz</Text>
        </LogoAnchor>
        <Pressable onPress={finish} accessibilityRole="button" hitSlop={8} style={styles.skip}>
          <Text style={styles.skipText}>{upper(t('onboarding.skip'))}</Text>
        </Pressable>
      </View>

      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        style={styles.pager}
      >
        <Page width={width} step={1} title={t('onboarding.title1')} text={t('onboarding.text1')} artGap={24}>
          <BeforeAfterArt />
        </Page>
        <Page width={width} step={2} title={t('onboarding.title2')} text={t('onboarding.text2')} artGap={28}>
          <LookGridArt />
        </Page>
      </Animated.ScrollView>

      <View style={styles.dots} accessibilityLabel={t('onboarding.stepLabel', { n: page + 1, total: PAGES })}>
        {Array.from({ length: PAGES }, (_, i) => (
          <Dot key={i} index={i} offset={offset} width={width} />
        ))}
      </View>

      <View style={styles.action}>
        <Button
          label={t(last ? 'onboarding.start' : 'onboarding.continue')}
          height={58}
          trailing={<Icon name="arrowRight" size={18} strokeWidth={2.4} color={colors.textOnLime} />}
          onPress={next}
        />
      </View>
    </View>
  );
}

type PageProps = { width: number; step: number; title: string; text: string; artGap: number; children: ReactNode };

function Page({ width, step, title, text, artGap, children }: PageProps) {
  const { t } = useTranslation();
  return (
    <View style={[styles.page, { width }]}>
      <View style={[styles.art, { marginTop: artGap }]}>{children}</View>
      <View style={styles.copy}>
        <Text style={styles.step}>● {upper(t('onboarding.step', { n: String(step).padStart(2, '0') }))}</Text>
        <Text style={styles.title} accessibilityRole="header">
          {upper(title)}
        </Text>
        <Text style={styles.text}>{text}</Text>
      </View>
    </View>
  );
}

/** Aktif nokta 28px lime çubuk; kaydırırken genişlik ve renk akar. */
function Dot({ index, offset, width }: { index: number; offset: SharedValue<number>; width: number }) {
  const style = useAnimatedStyle(() => {
    const distance = Math.min(1, Math.abs(offset.value / width - index));
    return {
      width: interpolate(distance, [0, 1], [28, 6]),
      backgroundColor: interpolateColor(distance, [0, 1], [colors.lime, DOT_OFF]),
    };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  header: { paddingHorizontal: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { fontFamily: fonts.logo, fontSize: 32, lineHeight: 36, color: colors.text },
  skip: { paddingVertical: 12 },
  skipText: { fontFamily: fonts.label, fontSize: 16, lineHeight: 18, letterSpacing: 1.28, color: colors.textMuted },
  pager: { flex: 1 },
  page: { flex: 1, paddingHorizontal: 24 },
  art: { flex: 1, marginBottom: 20 },
  copy: { gap: 12 },
  step: { fontFamily: fonts.label, fontSize: 14, lineHeight: 16, letterSpacing: 1.68, color: colors.lime },
  // Satırlar tasarımdaki gibi sıkı (37px); ilk satırdaki Ü/Ö/Ç noktaları kesilmesin diye üstte pay,
  // aradaki boşluk aynı kalsın diye eksi kenar boşluğu.
  title: { marginTop: -8, paddingTop: 8, fontFamily: fonts.heading, fontSize: 36, lineHeight: 37, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22.5, color: '#B4B4B0' },
  dots: { flexDirection: 'row', gap: 6, marginVertical: 24, paddingHorizontal: 24 },
  dot: { height: 6, borderRadius: 3 },
  action: { paddingHorizontal: 24 },
});
