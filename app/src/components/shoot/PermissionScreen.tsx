import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { colors, fonts } from '@/theme';

import { CornerBrackets } from './parts';

type PermissionScreenProps = {
  icon: IconName;
  /** lime = izin iste (04d) · turuncu = kapalı (04e). */
  tone: string;
  kicker: string;
  title: string;
  text: string;
  /** Ortadaki kutu: madde listesi ya da adım adım ayar yolu. */
  children: ReactNode;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel: string;
  onSecondary: () => void;
  onBack: () => void;
  backLabel: string;
};

/** 04d / 04e ortak iskeleti: büyük ikon kutusu, başlık, kutu, alt düğmeler. */
export function PermissionScreen(props: PermissionScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 40) }]}>
      <View style={styles.top}>
        <IconButton icon="arrowLeft" onPress={props.onBack} accessibilityLabel={props.backLabel} />
      </View>
      <View style={styles.art}>
        <Icon name={props.icon} size={64} strokeWidth={1.6} color={props.tone} />
        <CornerBrackets color="#3A3A3F" inset={14} size={16} />
      </View>
      <View style={styles.copy}>
        <Text style={[styles.kicker, { color: props.tone }]}>● {upper(props.kicker)}</Text>
        <Text style={styles.title} accessibilityRole="header">
          {upper(props.title)}
        </Text>
        <Text style={styles.text}>{props.text}</Text>
      </View>
      {props.children}
      <View style={styles.actions}>
        <Button label={props.primaryLabel} height={58} onPress={props.onPrimary} />
        <Button label={props.secondaryLabel} variant="text" height={48} onPress={props.onSecondary} />
      </View>
    </View>
  );
}

/** Kesik çizgili madde kutusu (04d). */
export function PermissionPoints({ points }: { points: string[] }) {
  return (
    <View style={styles.points}>
      {points.map((point) => (
        <View key={point} style={styles.point}>
          <Icon name="tick" size={18} strokeWidth={2.4} color={colors.lime} />
          <Text style={styles.pointText}>{point}</Text>
        </View>
      ))}
    </View>
  );
}

/** Ayarlar yolu (04e): numaralı 3 satır, sonuncusunda lime anahtar çizimi. */
export function SettingsSteps({ steps }: { steps: { before: string; bold: string }[] }) {
  return (
    <View style={styles.steps}>
      {steps.map((step, i) => (
        <View key={step.bold} style={[styles.step, i < steps.length - 1 && styles.stepDivider]}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>{i + 1}</Text>
          </View>
          <Text style={styles.stepText}>
            {step.before} <Text style={styles.stepBold}>{step.bold}</Text>
          </Text>
          {i === steps.length - 1 ? (
            <View style={styles.toggle} accessibilityElementsHidden importantForAccessibility="no">
              <View style={styles.toggleKnob} />
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black, paddingHorizontal: 24 },
  top: { flexDirection: 'row' },
  art: {
    marginTop: 28,
    alignSelf: 'center',
    width: 128,
    height: 128,
    borderRadius: 32,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { marginTop: 28, gap: 12, alignItems: 'center' },
  kicker: { fontFamily: fonts.label, fontSize: 14, lineHeight: 16, letterSpacing: 1.68 },
  title: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 31.5, color: colors.text, textAlign: 'center' },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22.5, color: '#B4B4B0', textAlign: 'center' },
  points: {
    marginTop: 24,
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#2F2F34',
  },
  point: { flexDirection: 'row', gap: 10 },
  pointText: { flex: 1, fontFamily: fonts.body, fontSize: 14, lineHeight: 19.6, color: colors.text },
  steps: {
    marginTop: 24,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  step: { height: 50, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: colors.black,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: { fontFamily: fonts.label, fontSize: 12, lineHeight: 14, color: colors.textMuted },
  stepText: { flex: 1, fontFamily: fonts.body, fontSize: 14, lineHeight: 18, color: colors.text },
  stepBold: { fontFamily: fonts.bodySemiBold },
  toggle: { width: 40, height: 24, borderRadius: 12, backgroundColor: colors.lime },
  toggleKnob: { position: 'absolute', right: 3, top: 3, width: 18, height: 18, borderRadius: 9, backgroundColor: colors.black },
  actions: { marginTop: 'auto', paddingTop: 32, gap: 6 },
});
