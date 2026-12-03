import * as Haptics from 'expo-haptics';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import {
  ADJUSTMENT_KEYS,
  type AdjustmentKey,
  type Adjustments,
  countChanges,
  formatAdjustment,
  isBipolar,
  withAdjustment,
} from '@/lib/edit/adjustments';
import { colors, fonts, space } from '@/theme';

import { EditRuler } from './EditRuler';
import { EditToolbar } from './EditToolbar';

const NO_ADJUSTMENTS: Adjustments = {};

type EditorProps = {
  adjustments: Adjustments;
  onChange: (next: Adjustments) => void;
  /** Fotoğraf alanının içeriği; HOLD sırasında `shown` boş tariftir. */
  renderPhoto: (shown: Adjustments) => ReactNode;
  /** Sağ alttaki tarih damgası (AI çekimleri). */
  stamp?: string;
  /** Skia görselleri hazırlanıyor / hazırlanamadı. */
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  onClose: () => void;
  /** Başlığın sağındaki düğme (DONE / SAVE). */
  action: ReactNode;
  footer?: ReactNode;
};

/**
 * 06e · Edit ekranının gövdesi: başlık, fotoğraf (HOLD ile karşılaştırma), seçili ayarın
 * cetveli ve ayar karoları. AI çekimi düzenleme ve hızlı düzenleme (AI'sız) bunu paylaşır.
 */
export function Editor(props: EditorProps) {
  const { adjustments, onChange, renderPhoto, stamp, loading, failed, onRetry, onClose, action, footer } = props;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  // Açılışta ilk değişmiş ayar seçili (yoksa Exposure).
  const [selected, setSelected] = useState<AdjustmentKey>(
    () => ADJUSTMENT_KEYS.find((key) => adjustments[key]) ?? 'exposure',
  );
  const [comparing, setComparing] = useState(false);

  const value = adjustments[selected] ?? 0;
  const name = t(`edit.${selected}`);

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, space.xl) }]}>
      <View style={styles.header}>
        <IconButton icon="close" onPress={onClose} accessibilityLabel={t('common.cancel')} />
        {/* Başlık ekranın tam ortasında; sağdaki düğme (SAVE → SAVED) genişlese de kaymaz. */}
        <View style={styles.titleBox} pointerEvents="none" accessible accessibilityRole="header">
          <Text style={styles.changes}>{upper(t('edit.changes', { count: countChanges(adjustments) }))}</Text>
          <Text style={styles.title}>{upper(t('edit.title'))}</Text>
        </View>
        {action}
      </View>

      <Pressable
        style={styles.photo}
        onPressIn={() => {
          if (failed) return;
          Haptics.selectionAsync();
          setComparing(true);
        }}
        onPressOut={() => setComparing(false)}
        accessibilityRole="image"
        accessibilityLabel={t('edit.holdLabel')}
      >
        {renderPhoto(comparing ? NO_ADJUSTMENTS : adjustments)}
        {stamp ? <Text style={styles.stamp}>{stamp}</Text> : null}
        {failed ? (
          <View style={styles.overlay}>
            <Icon name="wifiOff" size={26} color={colors.textMuted} />
            <Text style={styles.overlayText}>{t('edit.loadError')}</Text>
            <Button label={t('edit.retry')} height={44} variant="secondary" onPress={onRetry} />
          </View>
        ) : (
          <>
            <View style={styles.hold} pointerEvents="none">
              <Icon name="compare" size={14} color={colors.text} />
              <Text style={styles.holdText}>{upper(t('edit.hold'))}</Text>
            </View>
            {loading ? <ActivityIndicator style={styles.spinner} color={colors.lime} /> : null}
          </>
        )}
      </Pressable>

      <View style={styles.control}>
        <View style={styles.controlRow}>
          <Text style={styles.controlName}>{upper(name)}</Text>
          <Text style={styles.controlValue}>{formatAdjustment(selected, value)}</Text>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync();
              onChange(withAdjustment(adjustments, selected, 0));
            }}
            disabled={value === 0}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={t('edit.resetLabel', { name })}
            accessibilityState={{ disabled: value === 0 }}
          >
            <Text style={[styles.reset, value === 0 && styles.resetDisabled]}>{upper(t('edit.reset'))}</Text>
          </Pressable>
        </View>
        <EditRuler
          value={value}
          min={isBipolar(selected) ? -100 : 0}
          accessibilityLabel={name}
          onChange={(next) => onChange(withAdjustment(adjustments, selected, next))}
        />
      </View>

      <EditToolbar adjustments={adjustments} selected={selected} onSelect={setSelected} />
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black, paddingHorizontal: space.xl, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titleBox: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 2 },
  changes: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56, color: colors.textMuted },
  title: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 20, letterSpacing: 0.68, color: colors.text },
  photo: { flex: 1, maxHeight: 430, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.surfaceMuted },
  stamp: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    fontFamily: fonts.label,
    fontSize: 17,
    lineHeight: 19,
    color: '#FF8A4C',
  },
  hold: {
    position: 'absolute',
    right: 12,
    top: 12,
    height: 32,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(11,11,12,0.8)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  holdText: { fontFamily: fonts.label, fontSize: 12, lineHeight: 14, letterSpacing: 1.2, color: colors.text },
  spinner: { position: 'absolute', left: 14, top: 18 },
  overlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(11,11,12,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  overlayText: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 18, color: colors.text },
  control: { gap: 10, marginTop: 2 },
  controlRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  controlName: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56, color: colors.textMuted },
  controlValue: { fontFamily: fonts.label, fontSize: 16, lineHeight: 19, color: colors.lime },
  reset: { fontFamily: fonts.label, fontSize: 12, lineHeight: 14, letterSpacing: 1.2, color: colors.textMuted },
  resetDisabled: { opacity: 0.4 },
});
