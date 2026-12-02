import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { type LayoutChangeEvent, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/IconButton";
import { Text } from "@/components/ui/Text";
import type { Effect } from "@/data/effects";
import { useSignedUrl } from "@/data/generation";
import { upper } from "@/i18n";
import { localized } from "@/lib/localized";
import type { Generation } from "@/lib/shoot/generate";
import { colors, fonts, space } from "@/theme";

import { CornerBrackets } from "./parts";

/** Bitmeden %95'te bekler; gerçek bitiş Realtime ile gelir. */
const MAX_FAKE = 95;
const STEPS = ["scan", "light", "look", "finish"] as const;

/** Geçen süreye göre tahmini ilerleme (sağlayıcı yüzde vermiyor). */
function useProgress(startedAt: string, estSeconds: number) {
  const [percent, setPercent] = useState(0);
  useEffect(() => {
    const started = new Date(startedAt).getTime();
    const update = () => {
      const elapsed = (Date.now() - started) / 1000;
      // Yavaşlayan eğri: tahmini sürede ~%80, sonra %95'e yaklaşır.
      const value =
        MAX_FAKE * (1 - Math.exp((-1.6 * elapsed) / Math.max(estSeconds, 1)));
      setPercent(Math.round(value));
    };
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [startedAt, estSeconds]);
  return percent;
}

/** 05 · İşleniyor. Kullanıcı çıkabilir; çekim galeriye düşer. */
export function ProcessingView({
  generation,
  effect,
}: {
  generation: Generation;
  effect: Effect | undefined;
}) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { data: originalUrl } = useSignedUrl(
    "originals",
    generation.input_path,
  );
  const est = effect?.est_seconds ?? 15;
  const percent = useProgress(generation.created_at, est);
  const stepIndex = Math.min(3, Math.floor(percent / 25));

  const [frameHeight, setFrameHeight] = useState(0);
  const scan = useSharedValue(0);
  useEffect(() => {
    scan.set(
      withRepeat(
        withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.quad) }),
        -1,
        true,
      ),
    );
  }, [scan]);
  const lineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: scan.value * frameHeight }],
  }));
  const developedStyle = useAnimatedStyle(() => ({
    height: scan.value * frameHeight,
  }));

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: insets.top,
          paddingBottom: Math.max(insets.bottom, space.xl),
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.headText}>
          <Text style={styles.kicker}>● {upper(t("processing.kicker"))}</Text>
          <Text style={styles.title} accessibilityRole="header">
            {upper(t("processing.title"))}
          </Text>
        </View>
        <IconButton
          icon="close"
          onPress={() => router.back()}
          accessibilityLabel={t("processing.leave")}
        />
      </View>

      <View
        style={styles.frame}
        onLayout={(e: LayoutChangeEvent) =>
          setFrameHeight(e.nativeEvent.layout.height)
        }
      >
        {originalUrl ? (
          <Image
            source={{ uri: originalUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
          />
        ) : null}
        <Animated.View style={[styles.developed, developedStyle]} />
        <Animated.View style={[styles.line, lineStyle]} />
        <CornerBrackets color={colors.cream} inset={14} size={18} />
        <View style={styles.rec}>
          <View style={styles.recDot} />
          <Text style={styles.recText}>REC</Text>
        </View>
      </View>

      <View style={styles.status}>
        <View style={styles.lookBox}>
          <Text style={styles.lookLabel}>{upper(t("processing.look"))}</Text>
          <Text style={styles.lookName}>
            {effect ? localized(effect.name, i18n.language) : ""}
          </Text>
        </View>
        <Text
          style={styles.percent}
          accessibilityLabel={t("processing.percentLabel", { n: percent })}
        >
          {percent}
          <Text style={styles.percentSign}>%</Text>
        </Text>
      </View>

      <View style={styles.progressBox}>
        <View style={styles.bar}>
          <View style={[styles.barFill, { width: `${percent}%` }]} />
        </View>
        <View style={styles.steps}>
          {STEPS.map((step, i) => {
            const done = i < stepIndex;
            const current = i === stepIndex;
            const color = done
              ? colors.lime
              : current
                ? colors.text
                : "#8A8A90";
            return (
              <Text key={step} style={[styles.step, { color }]}>
                {done ? "✓ " : current ? "● " : ""}
                {upper(t(`processing.step_${step}`))}
              </Text>
            );
          })}
        </View>
      </View>

      <View style={styles.tip}>
        <Icon name="bolt" size={22} color={colors.lime} />
        <Text style={styles.tipText}>{t("processing.tip", { n: est })}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.black,
    paddingHorizontal: space.xl,
    gap: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  headText: { gap: 4 },
  kicker: {
    fontFamily: fonts.label,
    fontSize: 14,
    lineHeight: 16,
    letterSpacing: 1.68,
    color: colors.lime,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: 0.48,
    color: colors.text,
  },
  frame: {
    flex: 1,
    maxHeight: 360,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: "#2A2A2E",
  },
  developed: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    backgroundColor: "rgba(245,245,240,0.14)",
  },
  line: {
    position: "absolute",
    left: 0,
    right: 0,
    top: -1.5,
    height: 3,
    backgroundColor: colors.lime,
    boxShadow: `0 0 18px ${colors.lime}`,
  },
  rec: {
    position: "absolute",
    left: 40,
    top: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  recDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.orange,
  },
  recText: {
    fontFamily: fonts.label,
    fontSize: 14,
    lineHeight: 16,
    color: colors.text,
  },
  status: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  lookBox: { gap: 4 },
  lookLabel: {
    fontFamily: fonts.label,
    fontSize: 13,
    lineHeight: 15,
    letterSpacing: 1.3,
    color: colors.textMuted,
  },
  lookName: {
    fontFamily: fonts.headingSemiBold,
    fontSize: 16,
    lineHeight: 19,
    color: colors.text,
  },
  percent: {
    fontFamily: fonts.heading,
    fontSize: 56,
    lineHeight: 56,
    color: colors.lime,
  },
  percentSign: { fontSize: 26 },
  progressBox: { gap: 10 },
  bar: {
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.surfaceMuted,
    overflow: "hidden",
  },
  barFill: { height: "100%", borderRadius: 5, backgroundColor: colors.lime },
  steps: { flexDirection: "row", justifyContent: "space-between" },
  step: {
    fontFamily: fonts.label,
    fontSize: 13,
    lineHeight: 15,
    letterSpacing: 0.78,
  },
  tip: {
    marginTop: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tipText: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18.2,
    color: colors.textSecondary,
  },
});
