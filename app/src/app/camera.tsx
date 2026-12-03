import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PermissionPoints, PermissionScreen, SettingsSteps } from '@/components/shoot/PermissionScreen';
import { CornerBrackets } from '@/components/shoot/parts';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useCatalog } from '@/data/effects';
import { upper, upperName } from '@/i18n';
import { localized } from '@/lib/localized';
import { useShootDraft } from '@/lib/shoot/draft';
import { pickFromLibrary } from '@/lib/shoot/pick';
import { colors, fonts } from '@/theme';

/**
 * 04a · Kamera. İzin hiç sorulmadıysa önce 04d (bizim ön ekranımız → sistem penceresi),
 * reddedildiyse 04e (Ayarlar'a yönlendirme). Çekilen ya da seçilen foto taslağa yazılır.
 */
export default function CameraScreen() {
  const { t } = useTranslation();
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const setPhoto = useShootDraft((s) => s.setPhoto);

  // Ayarlar'dan dönünce izni tekrar oku (04e → kamera).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void getPermission();
    });
    return () => sub.remove();
  }, [getPermission]);

  const pickInstead = async () => {
    const picked = await pickFromLibrary();
    if (picked) {
      setPhoto(picked);
      router.back();
    }
  };

  if (!permission) return <View style={styles.black} />;

  if (!permission.granted) {
    const blocked = permission.status === 'denied' && !permission.canAskAgain;
    return blocked ? (
      <PermissionScreen
        icon="cameraOff"
        tone={colors.orange}
        kicker={t('camera.offKicker')}
        title={t('camera.offTitle')}
        text={t('camera.offText')}
        primaryLabel={t('common.openSettings')}
        onPrimary={() => void Linking.openSettings()}
        secondaryLabel={t('camera.useLibrary')}
        onSecondary={() => void pickInstead()}
        onBack={() => router.back()}
        backLabel={t('effect.back')}
      >
        <SettingsSteps
          steps={[
            { before: t('camera.step1'), bold: t('camera.step1Bold') },
            { before: t('camera.step2'), bold: 'Lumoz' },
            { before: t('camera.step3'), bold: t('camera.step3Bold') },
          ]}
        />
      </PermissionScreen>
    ) : (
      <PermissionScreen
        icon="camera"
        tone={colors.lime}
        kicker={t('camera.accessKicker')}
        title={t('camera.accessTitle')}
        text={t('camera.accessText')}
        primaryLabel={t('camera.allow')}
        onPrimary={() => void requestPermission()}
        secondaryLabel={t('camera.useLibrary')}
        onSecondary={() => void pickInstead()}
        onBack={() => router.back()}
        backLabel={t('effect.back')}
      >
        <PermissionPoints points={[t('camera.point1'), t('camera.point2'), t('camera.point3')]} />
      </PermissionScreen>
    );
  }

  return <Viewfinder onLibrary={() => void pickInstead()} />;
}

function Viewfinder({ onLibrary }: { onLibrary: () => void }) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { catalog } = useCatalog();
  const effect = catalog?.bySlug(slug);
  const draft = useShootDraft((s) => s.photo);
  const setPhoto = useShootDraft((s) => s.setPhoto);

  const camera = useRef<CameraView>(null);
  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [flash, setFlash] = useState(false);
  const [timer, setTimer] = useState(false);
  const [mirror, setMirror] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [shooting, setShooting] = useState(false);

  const capture = async () => {
    if (!camera.current) return;
    setShooting(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const picture = await camera.current.takePictureAsync({ quality: 0.9, exif: false });
      setPhoto({ uri: picture.uri, width: picture.width, height: picture.height, inputPath: null });
      router.back();
    } catch (error) {
      console.warn('[camera]', error);
    } finally {
      setShooting(false);
    }
  };

  const shutter = () => {
    if (shooting || countdown !== null) return;
    if (!timer) {
      void capture();
      return;
    }
    // 3 sn geri sayım
    let left = 3;
    setCountdown(left);
    const tick = setInterval(() => {
      left -= 1;
      Haptics.selectionAsync();
      if (left === 0) {
        clearInterval(tick);
        setCountdown(null);
        void capture();
      } else setCountdown(left);
    }, 1000);
  };

  const toggle = (setter: (fn: (v: boolean) => boolean) => void) => () => {
    Haptics.selectionAsync();
    setter((v) => !v);
  };

  return (
    <View style={styles.black}>
      <View style={styles.preview}>
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          facing={facing}
          flash={flash ? 'on' : 'off'}
          mirror={mirror}
          animateShutter
        />
        <View style={[StyleSheet.absoluteFill, { top: insets.top + 58 }]} pointerEvents="none">
          <CornerBrackets color="rgba(245,245,240,0.7)" inset={22} size={22} />
        </View>
        {countdown !== null ? (
          <View style={styles.countdown} pointerEvents="none">
            <Text style={styles.countdownText}>{countdown}</Text>
          </View>
        ) : null}

        <View style={[styles.topBar, { top: insets.top }]}>
          <RoundButton icon="close" label={t('camera.close')} onPress={() => router.back()} />
          {effect ? (
            <View style={styles.lookPill}>
              <View style={styles.lookDot} />
              <Text style={styles.lookText}>{upperName(localized(effect.name, i18n.language))}</Text>
            </View>
          ) : null}
          <RoundButton
            icon="bolt"
            label={t(flash ? 'camera.flashOn' : 'camera.flashOff')}
            selected={flash}
            color={flash ? colors.lime : colors.text}
            onPress={toggle(setFlash)}
          />
        </View>
      </View>

      <View style={styles.modes}>
        <Mode label={t('camera.timer')} active={timer} onPress={toggle(setTimer)} />
        <Text style={[styles.mode, { color: colors.lime }]}>{upper(t('camera.photo'))}</Text>
        <Mode label={t('camera.mirror')} active={mirror} onPress={toggle(setMirror)} />
      </View>

      <View style={[styles.controls, { bottom: Math.max(insets.bottom, 20) + 20 }]}>
        <Pressable
          onPress={onLibrary}
          accessibilityRole="button"
          accessibilityLabel={t('camera.openLibrary')}
          style={styles.library}
        >
          {draft ? <Image source={{ uri: draft.uri }} style={styles.libraryImage} contentFit="cover" /> : null}
          <View style={styles.libraryBadge}>
            <Icon name="gallery" size={12} color={colors.text} />
          </View>
        </Pressable>
        <Pressable
          onPress={shutter}
          disabled={shooting}
          accessibilityRole="button"
          accessibilityLabel={t('camera.takePhoto')}
          style={({ pressed }) => [styles.shutter, pressed && styles.shutterPressed]}
        >
          <View style={styles.shutterInner} />
        </Pressable>
        <Pressable
          onPress={() => {
            Haptics.selectionAsync();
            setFacing((f) => (f === 'front' ? 'back' : 'front'));
          }}
          accessibilityRole="button"
          accessibilityLabel={t('camera.flip')}
          style={styles.flip}
        >
          <Icon name="flip" size={22} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );
}

function RoundButton(props: {
  icon: 'close' | 'bolt';
  label: string;
  onPress: () => void;
  color?: string;
  selected?: boolean;
}) {
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityState={props.selected === undefined ? undefined : { selected: props.selected }}
      style={styles.round}
    >
      <Icon name={props.icon} size={20} color={props.color ?? colors.text} />
    </Pressable>
  );
}

function Mode({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="switch" accessibilityState={{ checked: active }}>
      <Text style={[styles.mode, { color: active ? colors.lime : '#6A6A70' }]}>{upper(label)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  black: { flex: 1, backgroundColor: '#000' },
  preview: {
    height: '75.8%',
    overflow: 'hidden',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    backgroundColor: '#1A1A1A',
  },
  topBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(11,11,12,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lookPill: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: 'rgba(11,11,12,0.6)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lookDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.lime },
  lookText: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.3, color: colors.text },
  countdown: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  countdownText: { fontFamily: fonts.heading, fontSize: 120, lineHeight: 130, color: colors.cream },
  modes: { marginTop: 16, flexDirection: 'row', justifyContent: 'center', gap: 22 },
  mode: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56 },
  controls: {
    position: 'absolute',
    left: 32,
    right: 32,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  library: {
    width: 52,
    height: 52,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.cream,
    backgroundColor: colors.surface,
  },
  libraryImage: { flex: 1, borderRadius: 10 },
  libraryBadge: {
    position: 'absolute',
    right: -7,
    bottom: -7,
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutter: { width: 84, height: 84, borderRadius: 42, borderWidth: 4, borderColor: colors.cream, padding: 5 },
  shutterPressed: { transform: [{ scale: 0.95 }] },
  shutterInner: { flex: 1, borderRadius: 40, backgroundColor: colors.cream },
  flip: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
