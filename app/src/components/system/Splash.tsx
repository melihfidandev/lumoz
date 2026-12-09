import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
import { type LayoutChangeEvent, Platform, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { create } from 'zustand';

import { colors, fonts } from '@/theme';

/**
 * Açılış (KARARLAR §2 Splash, seçenek C "koyu zemin, sakin"):
 * sistem splash'ı = koyu zemin + ortada lime "Lumoz". Uygulama hazır olunca aynı görüntü
 * burada devam eder: logo küçülüp ekrandaki logonun (LogoAnchor) yerine kayar ve kreme döner,
 * içerik aşağıdan solarak gelir. ~0,55 sn, sadece soğuk açılışta.
 */

type Rect = { x: number; y: number; width: number; height: number };

const useSplashStore = create<{ target: Rect | null; done: boolean }>(() => ({ target: null, done: false }));

/** İçerik bu kadar aşağıdan gelir; hedef ölçülürken bu kayma hesaptan düşülür. */
const CONTENT_OFFSET = 14;
const MOVE_MS = 380;
const FADE_DELAY_MS = 220;
const FADE_MS = 320;
/** Ekranda logo yoksa (ör. derin bağlantı) en fazla bu kadar beklenir, sonra sadece solar. */
const TARGET_WAIT_MS = 800;
/**
 * Sistem splash'ındaki yazıyla aynı boy (app.json expo-splash-screen: iOS imageWidth 340, Android 245).
 * Android 12+ logoyu ortadaki 192dp'lik daireye kırpar; orada yazı daireye sığacak kadar küçük.
 */
const LOGO_SIZE = Platform.OS === 'android' ? (72 * 245) / 340 : 72;
/** Katman ne olursa olsun en geç bu süre sonra kalkar (bekleme + hareket + solma ~1,4 sn). */
const SAFETY_MS = TARGET_WAIT_MS + FADE_DELAY_MS + FADE_MS + 200;

const finishSplash = () => useSplashStore.setState({ done: true });

/**
 * Ekrandaki "Lumoz" logosunu sarar: açılış animasyonu logoyu buraya taşır. Animasyon bitene
 * kadar gizli durur (üst üste iki logo görünmesin).
 */
export function LogoAnchor({ children }: { children: ReactNode }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const done = useSplashStore((s) => s.done);
  const onLayout = () => {
    if (useSplashStore.getState().done) return;
    ref.current?.measureInWindow((x, y, width, height) => {
      if (width > 0) useSplashStore.setState({ target: { x, y: y - CONTENT_OFFSET, width, height } });
    });
  };
  return (
    <View ref={ref} onLayout={onLayout} style={!done && styles.hidden}>
      {children}
    </View>
  );
}

/** Uygulama içeriğini sarar ve üstüne açılış katmanını çizer. */
export function SplashTransition({ children }: { children: ReactNode }) {
  const reduceMotion = useReducedMotion();
  const done = useSplashStore((s) => s.done);
  const target = useSplashStore((s) => s.target);
  const [logo, setLogo] = useState<Rect | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const started = useRef(false);

  const move = useSharedValue(0);
  const veil = useSharedValue(1);
  const offset = useSharedValue(reduceMotion ? 0 : CONTENT_OFFSET);
  const delta = useSharedValue({ dx: 0, dy: 0, scale: 1 });

  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), TARGET_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  // Emniyet: animasyon kesilse ya da hiç başlamasa bile katman bu süre sonunda kalkar
  // (yoksa logo her ekranın üstünde asılı kalır).
  useEffect(() => {
    if (done) return;
    const timer = setTimeout(finishSplash, SAFETY_MS);
    return () => clearTimeout(timer);
  }, [done]);

  const ready = logo !== null && (target !== null || timedOut);
  useEffect(() => {
    if (!ready || started.current || !logo) return;
    started.current = true;
    // Kesilen animasyonda da (finished=false) bitir.
    const fadeOut = (delay: number) =>
      withDelay(
        delay,
        withTiming(0, { duration: FADE_MS, easing: Easing.out(Easing.quad) }, () => {
          scheduleOnRN(finishSplash);
        }),
      );

    if (reduceMotion || !target) {
      // Hareket yok: logo ile perde birlikte solar.
      veil.set(fadeOut(0));
      offset.set(withTiming(0, { duration: FADE_MS }));
      return;
    }
    delta.set({ dx: target.x - logo.x, dy: target.y - logo.y, scale: target.width / logo.width });
    move.set(withTiming(1, { duration: MOVE_MS, easing: Easing.bezier(0.5, 0, 0.15, 1) }));
    veil.set(fadeOut(FADE_DELAY_MS));
    offset.set(withDelay(FADE_DELAY_MS, withTiming(0, { duration: FADE_MS, easing: Easing.out(Easing.cubic) })));
  }, [ready, logo, target, reduceMotion, move, veil, offset, delta]);

  const contentStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));
  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.value }));
  // Logo, perde solarken hedefte kalır; bitişte gerçek logo aynı yerde görünür.
  const logoBoxStyle = useAnimatedStyle(() => {
    const { dx, dy, scale } = delta.value;
    return {
      opacity: reduceMotion ? veil.value : 1,
      transform: [
        { translateX: dx * move.value },
        { translateY: dy * move.value },
        { scale: 1 + (scale - 1) * move.value },
      ],
    };
  });
  const logoTextStyle = useAnimatedStyle(() => ({
    color: interpolateColor(move.value, [0, 1], [colors.lime, colors.cream]),
  }));

  const onLogoLayout = (e: LayoutChangeEvent) => {
    const { x, y, width, height } = e.nativeEvent.layout;
    if (!logo) setLogo({ x, y, width, height });
  };

  return (
    <>
      <Animated.View style={[styles.content, contentStyle]}>{children}</Animated.View>
      {done ? null : (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Animated.View style={[StyleSheet.absoluteFill, styles.veil, veilStyle]} />
          <View style={styles.center}>
            <Animated.View style={[styles.logoBox, logoBoxStyle]} onLayout={onLogoLayout}>
              <Animated.Text style={[styles.logo, logoTextStyle]} allowFontScaling={false}>
                Lumoz
              </Animated.Text>
            </Animated.View>
          </View>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  hidden: { opacity: 0 },
  content: { flex: 1 },
  veil: { backgroundColor: colors.black },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  logoBox: { transformOrigin: 'top left' },
  logo: { fontFamily: fonts.logo, fontSize: LOGO_SIZE, lineHeight: LOGO_SIZE * 1.16 },
});
