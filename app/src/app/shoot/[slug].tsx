import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BalancePill, CornerBrackets, GenerateButton, SelectedLook } from '@/components/shoot/parts';
import { useStartShot } from '@/components/shoot/useStartShot';
import { Icon, type IconName } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { useCreditBalance } from '@/data/balance';
import { type Effect, useCatalog } from '@/data/effects';
import { upper } from '@/i18n';
import { useShootDraft } from '@/lib/shoot/draft';
import { pickFromLibrary } from '@/lib/shoot/pick';
import { colors, fonts, space } from '@/theme';

/**
 * 04 · Fotoğraf ekle (fotoğraf yokken) / 04b · Çekime hazır (fotoğraf seçilince).
 * `source=camera` ile gelinirse (detaydaki kamera, "Shoot again") kamera hemen açılır.
 */
export default function ShootScreen() {
  const { slug, source } = useLocalSearchParams<{ slug: string; source?: string }>();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { catalog } = useCatalog();
  const effect = catalog?.bySlug(slug);
  const photo = useShootDraft((s) => s.photo);

  const openCamera = () => router.push({ pathname: '/camera', params: { slug } });
  const openedCamera = useRef(false);
  useEffect(() => {
    if (source === 'camera' && !openedCamera.current) {
      openedCamera.current = true;
      openCamera();
    }
    // Sadece ilk açılışta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, space.xl) }]}>
      <View style={styles.header}>
        <IconButton icon="arrowLeft" onPress={() => router.back()} accessibilityLabel={t('effect.back')} />
        <Text style={styles.title} accessibilityRole="header">
          {upper(t(photo ? 'shoot.readyTitle' : 'shoot.addTitle'))}
        </Text>
        {photo ? <BalancePill /> : <View style={styles.spacer} />}
      </View>
      {effect ? (
        <Content effect={effect} onCamera={openCamera} />
      ) : (
        <>
          <Skeleton height={66} radius={14} />
          <Skeleton height={170} radius={20} />
        </>
      )}
    </View>
  );
}

function Content({ effect, onCamera }: { effect: Effect; onCamera: () => void }) {
  const { t } = useTranslation();
  const photo = useShootDraft((s) => s.photo);
  const setPhoto = useShootDraft((s) => s.setPhoto);
  const { data: balance } = useCreditBalance();
  const { start, busy, failed, sheets } = useStartShot();

  const library = async () => {
    const picked = await pickFromLibrary();
    if (picked) setPhoto(picked);
  };

  return (
    <>
      <SelectedLook effect={effect} />

      {photo ? (
        <>
          <View style={styles.photo}>
            <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
            <View style={styles.photoActions}>
              <PhotoAction icon="camera" label={t('shoot.retake')} onPress={onCamera} />
              <PhotoAction icon="gallery" label={t('shoot.library')} onPress={() => void library()} />
            </View>
          </View>
          <View style={styles.meta}>
            <Text style={styles.metaText}>{t('shoot.takesAbout', { n: effect.est_seconds })}</Text>
            {balance ? (
              <View style={styles.after} accessible accessibilityLabel={t('shoot.afterLabel', { n: balance.total - effect.cost })}>
                <Text style={styles.afterText}>{balance.total} →</Text>
                <Icon name="bolt" size={12} filled color={colors.lime} />
                <Text style={styles.afterText}>{Math.max(0, balance.total - effect.cost)}</Text>
              </View>
            ) : null}
          </View>
          {failed ? <Text style={styles.error}>{t('shoot.startFailed')}</Text> : null}
        </>
      ) : (
        <>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync();
              onCamera();
            }}
            accessibilityRole="button"
            accessibilityLabel={t('shoot.takeSelfie')}
            style={({ pressed }) => [styles.selfie, pressed && styles.pressed]}
          >
            <View style={styles.selfieIcon}>
              <Icon name="camera" size={26} color={colors.text} />
            </View>
            <Text style={styles.selfieText}>{upper(t('shoot.takeSelfie'))}</Text>
            <CornerBrackets color={colors.black} inset={14} size={16} />
          </Pressable>

          <Pressable
            onPress={() => void library()}
            accessibilityRole="button"
            accessibilityLabel={`${t('shoot.fromLibrary')}. ${t('shoot.fromLibraryText')}`}
            style={({ pressed }) => [styles.libraryRow, pressed && styles.libraryPressed]}
          >
            <View style={styles.libraryText}>
              <Text style={styles.libraryTitle}>{upper(t('shoot.fromLibrary'))}</Text>
              <Text style={styles.librarySub}>{t('shoot.fromLibraryText')}</Text>
            </View>
            <View style={styles.libraryIcon}>
              <Icon name="gallery" size={20} color={colors.black} />
            </View>
          </Pressable>

          <View style={styles.tips}>
            <Text style={styles.tipsTitle}>{upper(t('shoot.tipsTitle'))}</Text>
            <Tip ok text={t('shoot.tipFace')} />
            <Tip ok text={t('shoot.tipOne')} />
            <Tip ok={false} text={t('shoot.tipNoFilters')} />
          </View>
        </>
      )}

      <View style={styles.bottom}>
        <GenerateButton
          cost={effect.cost}
          disabled={!photo}
          busy={busy}
          onPress={() => {
            if (photo) start(effect, photo);
          }}
        />
      </View>
      {sheets}
    </>
  );
}

function PhotoAction({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.photoAction, pressed && styles.pressed]}>
      <Icon name={icon} size={18} color={colors.text} />
      <Text style={styles.photoActionText}>{label}</Text>
    </Pressable>
  );
}

function Tip({ ok, text }: { ok: boolean; text: string }) {
  return (
    <View style={styles.tip}>
      <Icon name={ok ? 'tick' : 'close'} size={18} strokeWidth={2.4} color={ok ? colors.lime : colors.orange} />
      <Text style={styles.tipText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black, paddingHorizontal: space.xl, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 20, letterSpacing: 0.68, color: colors.text },
  spacer: { width: 44, height: 44 },
  pressed: { opacity: 0.88 },
  selfie: {
    height: 170,
    borderRadius: 20,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  selfieIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selfieText: { fontFamily: fonts.heading, fontSize: 18, lineHeight: 21, letterSpacing: 0.72, color: colors.textOnLime },
  libraryRow: {
    height: 76,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  libraryPressed: { backgroundColor: colors.surfaceRaised },
  libraryText: { gap: 3 },
  libraryTitle: { fontFamily: fonts.heading, fontSize: 16, lineHeight: 19, letterSpacing: 0.64, color: colors.text },
  librarySub: { fontFamily: fonts.body, fontSize: 12, lineHeight: 15, color: colors.textMuted },
  libraryIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tips: { gap: 10, padding: 16, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: '#2F2F34' },
  tipsTitle: { fontFamily: fonts.label, fontSize: 14, lineHeight: 16, letterSpacing: 1.4, color: colors.textMuted },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tipText: { flex: 1, fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.text },
  photo: { flex: 1, minHeight: 0, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.surfaceMuted },
  photoActions: { position: 'absolute', left: 12, right: 12, bottom: 12, flexDirection: 'row', gap: 8 },
  photoAction: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(11,11,12,0.82)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  photoActionText: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 18, color: colors.text },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  metaText: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17, color: colors.textMuted },
  after: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  afterText: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.3, color: colors.textMuted },
  error: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17, color: colors.orange, textAlign: 'center' },
  bottom: { marginTop: 'auto' },
});
