import { type ReactNode, useEffect, useEffectEvent, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon, type IconName } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { colors, fonts } from '@/theme';

type AlertSheetProps = {
  open: boolean;
  onClose: () => void;
  /** Kapanma animasyonu bitti: ardından başka panel açılabilir (iOS iki Modal'ı üst üste açmaz). */
  onClosed?: () => void;
  accessibilityLabel: string;
  children: ReactNode;
  /**
   * Klavyeli panel (09b): panel klavyenin üstüne çıkar; açık klavyede dışarı ilk dokunuş
   * sadece klavyeyi kapatır.
   */
  keyboard?: boolean;
  /** İçerik aralığı; varsayılan 18 (09b'de 16). */
  gap?: number;
};

const OPEN_MS = 300;
const CLOSE_MS = 220;
/** Bu kadar aşağı çekilirse ya da hızlı fırlatılırsa kapanır. */
const DISMISS_DISTANCE = 90;
const DISMISS_VELOCITY = 900;

/**
 * Alttan açılan uyarı paneli (KARARLAR: toast yok, büyük durumlar için kendi panelimiz).
 * Tasarım: #161618 zemin, 28 köşe, üstte 40x5 tutamaç, arkada %74 karartma.
 * RN Modal üzerinde çalışır: tam ekran modallerin (kamera) üstünde de açılır.
 */
export function AlertSheet({
  open,
  onClose,
  onClosed,
  accessibilityLabel,
  children,
  keyboard = false,
  gap,
}: AlertSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const [mounted, setMounted] = useState(open);
  const progress = useSharedValue(0);
  const drag = useSharedValue(0);

  // Açılış: önce Modal'ı bağla, sonra kaydır. Kapanış: kaydır, sonra Modal'ı kaldır.
  if (open && !mounted) setMounted(true);
  const closed = useEffectEvent(() => {
    setMounted(false);
    if (mounted) onClosed?.();
  });
  useEffect(() => {
    if (open) {
      drag.set(0);
      progress.set(
        withTiming(1, {
          duration: OPEN_MS,
          easing: Easing.out(Easing.cubic),
        }),
      );
    } else {
      const unmount = () => closed();
      progress.set(
        withTiming(0, { duration: CLOSE_MS, easing: Easing.in(Easing.cubic) }, (finished) => {
          if (finished) scheduleOnRN(unmount);
        }),
      );
    }
  }, [open, progress, drag]);

  const pan = Gesture.Pan()
    .activeOffsetY(8)
    .onUpdate((e) => {
      drag.set(Math.max(0, e.translationY));
    })
    .onEnd((e) => {
      if (e.translationY > DISMISS_DISTANCE || e.velocityY > DISMISS_VELOCITY) scheduleOnRN(onClose);
      else drag.set(withSpring(0, { damping: 20, stiffness: 260 }));
    });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(progress.value, [0, 1], [screenHeight * 0.6, 0]) + drag.value,
      },
    ],
  }));
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value * 0.74,
  }));

  if (!mounted) return null;

  const onBackdrop = () => {
    if (keyboard && Keyboard.isVisible()) Keyboard.dismiss();
    else onClose();
  };

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onBackdrop} accessible={false} />
        </Animated.View>
        <KeyboardAvoidingView behavior="padding" enabled={keyboard} pointerEvents="box-none">
          <GestureDetector gesture={pan}>
            <Animated.View
              style={[styles.sheet, sheetStyle]}
              accessibilityViewIsModal
              accessibilityLabel={accessibilityLabel}
              onAccessibilityEscape={onClose}
            >
              <View style={styles.handleArea}>
                <View style={styles.handle} />
              </View>
              <View
                style={[
                  styles.content,
                  { paddingBottom: keyboard ? 20 : Math.max(insets.bottom, 34) },
                  gap !== undefined && { gap },
                ]}
              >
                {children}
              </View>
            </Animated.View>
          </GestureDetector>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

type AlertHeaderProps = {
  icon: IconName;
  iconColor: string;
  iconFilled?: boolean;
  /** İkon kutusunun sağ üstündeki yuvarlak rozet ("0", "!"). */
  /** Köşe rozeti: tek karakter daire, `pill` ise yazılı hap (10d "GOLD"). */
  badge?: { text: string; background: string; pill?: boolean };
  title: string;
  text: string;
  titleSize?: 22 | 24;
};

/** 56px ikon kutusu + başlık + gri açıklama. */
export function AlertHeader({ icon, iconColor, iconFilled, badge, title, text, titleSize = 22 }: AlertHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.iconBox}>
        <Icon name={icon} size={26} color={iconColor} filled={iconFilled} />
        {badge ? (
          <View style={[badge.pill ? styles.pill : styles.badge, { backgroundColor: badge.background }]}>
            <Text style={badge.pill ? styles.pillText : styles.badgeText}>{badge.text}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.headerText}>
        <Text style={[styles.title, { fontSize: titleSize, lineHeight: titleSize * 1.1 }]} accessibilityRole="header">
          {upper(title)}
        </Text>
        <Text style={styles.text}>{text}</Text>
      </View>
    </View>
  );
}

/** "Not now" gibi ikincil metin düğmesi (44px, gri; yıkıcıysa turuncu). */
export function SheetTextButton({ label, onPress, color }: { label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.textButton} hitSlop={4}>
      <Text style={[styles.textButtonLabel, color ? { color } : null]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: '#000' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: colors.borderStrong,
  },
  handleArea: { paddingTop: 12, alignItems: 'center' },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: '#3A3A3F' },
  content: { paddingHorizontal: 20, paddingTop: 18, gap: 18 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.black,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    right: -6,
    top: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: { position: 'absolute', right: -8, top: -7, paddingVertical: 2, paddingHorizontal: 5, borderRadius: 5 },
  pillText: { fontFamily: fonts.label, fontSize: 10, lineHeight: 12, letterSpacing: 0.8, color: colors.black },
  badgeText: {
    fontFamily: fonts.label,
    fontSize: 14,
    lineHeight: 16,
    color: colors.black,
  },
  headerText: { flex: 1, gap: 4 },
  title: { fontFamily: fonts.heading, letterSpacing: 0.44, color: colors.text },
  text: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 19.5,
    color: colors.textMuted,
  },
  textButton: {
    height: 44,
    marginTop: -8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textButtonLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 18,
    color: colors.textMuted,
  },
});
