import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AlertHeader, AlertSheet, SheetTextButton } from '@/components/ui/AlertSheet';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { REPORT_REASONS, type ReportReason } from '@/data/gallery';
import { upper } from '@/i18n';
import { colors, fonts } from '@/theme';

export type ShotSheet = 'none' | 'menu' | 'report' | 'reportSent' | 'delete';

type ShotSheetsProps = {
  sheet: ShotSheet;
  onSheet: (sheet: ShotSheet) => void;
  name: string;
  info: { date: string; size: string; cost: number };
  onReport: (reason: ReportReason) => Promise<void>;
  onDelete: () => Promise<void>;
};

/**
 * 07c menü · 07d bildir · 07e bildirim gönderildi · 10b silme onayı.
 * Tek panelde içerik değişir (iki modal üst üste açılıp kapanmasın).
 */
export function ShotSheets({ sheet, onSheet, name, info, onReport, onDelete }: ShotSheetsProps) {
  const { t } = useTranslation();
  const close = () => onSheet('none');
  const labels: Record<ShotSheet, string> = {
    none: '',
    menu: t('shotMenu.title'),
    report: t('report.title'),
    reportSent: t('report.sentTitle'),
    delete: t('deleteShot.title'),
  };
  return (
    <AlertSheet open={sheet !== 'none'} onClose={close} accessibilityLabel={labels[sheet]}>
      {sheet === 'menu' ? <MenuContent name={name} info={info} onSheet={onSheet} /> : null}
      {sheet === 'report' ? (
        <ReportContent
          onCancel={close}
          onSend={async (reason) => {
            await onReport(reason);
            onSheet('reportSent');
          }}
        />
      ) : null}
      {sheet === 'reportSent' ? (
        <>
          <AlertHeader
            icon="tickBold"
            iconColor={colors.lime}
            title={t('report.sentTitle')}
            text={t('report.sentText')}
          />
          <Button label={t('common.ok')} height={56} onPress={close} />
          <SheetTextButton label={t('report.deleteToo')} color={colors.orange} onPress={() => onSheet('delete')} />
        </>
      ) : null}
      {sheet === 'delete' ? <DeleteContent onCancel={close} onDelete={onDelete} /> : null}
    </AlertSheet>
  );
}

function MenuContent({ name, info, onSheet }: Pick<ShotSheetsProps, 'name' | 'info' | 'onSheet'>) {
  const { t } = useTranslation();
  return (
    <>
      <View style={styles.menuHead}>
        <Text style={styles.menuKicker}>{upper(t('shotMenu.title'))}</Text>
        <Text style={styles.menuName}>{name}</Text>
      </View>
      <View style={styles.infoRow}>
        <Info label={t('shotMenu.date')} value={info.date} />
        <Info label={t('shotMenu.size')} value={info.size} />
        <Info label={t('shotMenu.cost')} value={String(info.cost)} bolt />
      </View>
      <View style={styles.list}>
        <MenuRow
          icon="flag"
          title={t('shotMenu.report')}
          text={t('shotMenu.reportText')}
          color={colors.text}
          onPress={() => onSheet('report')}
          divider
        />
        <MenuRow
          icon="trash"
          title={t('shotMenu.delete')}
          text={t('shotMenu.deleteText')}
          color={colors.orange}
          onPress={() => onSheet('delete')}
        />
      </View>
      <SheetTextButton label={t('shotMenu.back')} onPress={() => onSheet('none')} />
    </>
  );
}

function Info({ label, value, bolt }: { label: string; value: string; bolt?: boolean }) {
  return (
    <View style={styles.info} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.infoLabel}>{upper(label)}</Text>
      <View style={styles.infoValueRow}>
        {bolt ? <Icon name="bolt" size={13} color={colors.text} /> : null}
        <Text style={styles.infoValue} numberOfLines={1}>
          {value}
        </Text>
      </View>
    </View>
  );
}

type MenuRowProps = {
  icon: IconName;
  title: string;
  text: string;
  color: string;
  onPress: () => void;
  divider?: boolean;
};

function MenuRow({ icon, title, text, color, onPress, divider }: MenuRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={text}
      style={({ pressed }) => [styles.menuRow, divider && styles.divider, pressed && styles.pressed]}
    >
      <Icon name={icon} size={20} color={color} />
      <View style={styles.menuRowText}>
        <Text style={[styles.rowTitle, { color }]}>{title}</Text>
        <Text style={styles.rowText}>{text}</Text>
      </View>
    </Pressable>
  );
}

function ReportContent({
  onCancel,
  onSend,
}: {
  onCancel: () => void;
  onSend: (reason: ReportReason) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [reason, setReason] = useState<ReportReason>('offensive');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const send = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await onSend(reason);
    } catch (error) {
      console.warn('[report]', error);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <AlertHeader icon="flag" iconColor={colors.textMuted} title={t('report.title')} text={t('report.text')} />
      <View style={styles.list} accessibilityRole="radiogroup" accessibilityLabel={t('report.reason')}>
        {REPORT_REASONS.map((key, i) => {
          const selected = key === reason;
          return (
            <Pressable
              key={key}
              onPress={() => setReason(key)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={t(`report.${key}`)}
              accessibilityHint={t(`report.${key}Text`)}
              style={[styles.radioRow, i < REPORT_REASONS.length - 1 && styles.divider]}
            >
              <View style={[styles.radio, selected && styles.radioOn]}>
                {selected ? <View style={styles.radioDot} /> : null}
              </View>
              <View style={styles.menuRowText}>
                <Text style={styles.rowTitle}>{t(`report.${key}`)}</Text>
                <Text style={styles.rowText}>{t(`report.${key}Text`)}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      {failed ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {t('report.failed')}
        </Text>
      ) : null}
      <Button
        label={t('report.send')}
        height={56}
        onPress={() => void send()}
        leading={busy ? <ActivityIndicator color={colors.black} /> : undefined}
      />
      <SheetTextButton label={t('common.cancel')} onPress={onCancel} />
    </>
  );
}

function DeleteContent({ onCancel, onDelete }: { onCancel: () => void; onDelete: () => Promise<void> }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const remove = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await onDelete();
    } catch (error) {
      console.warn('[delete]', error);
      setFailed(true);
      setBusy(false);
    }
  };
  return (
    <>
      <AlertHeader icon="trash" iconColor={colors.orange} title={t('deleteShot.title')} text={t('deleteShot.text')} />
      {failed ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {t('deleteShot.failed')}
        </Text>
      ) : null}
      <View style={styles.buttons}>
        <Button
          label={t('common.cancel')}
          variant="secondary"
          height={56}
          fontSize={15}
          stretch
          style={styles.cancel}
          onPress={onCancel}
        />
        <Button
          label={t('deleteShot.confirm')}
          variant="danger"
          height={56}
          fontSize={15}
          stretch
          leading={busy ? <ActivityIndicator color={colors.black} /> : undefined}
          onPress={() => void remove()}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  menuHead: { gap: 4 },
  menuKicker: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56, color: colors.textMuted },
  menuName: { fontFamily: fonts.heading, fontSize: 20, lineHeight: 24, color: colors.text },
  infoRow: { flexDirection: 'row', gap: 8 },
  info: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 3,
    borderRadius: 12,
    backgroundColor: colors.black,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  infoLabel: { fontFamily: fonts.label, fontSize: 12, lineHeight: 14, letterSpacing: 1.2, color: colors.textMuted },
  infoValueRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  infoValue: { flexShrink: 1, fontFamily: fonts.headingSemiBold, fontSize: 14, lineHeight: 17, color: colors.text },
  list: { borderRadius: 18, backgroundColor: colors.black, borderWidth: 1, borderColor: colors.borderStrong },
  menuRow: { height: 60, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  pressed: { opacity: 0.7 },
  menuRowText: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 19, color: colors.text },
  rowText: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 16, color: '#6E6E74' },
  radioRow: {
    minHeight: 58,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#4A4A50',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderWidth: 0, backgroundColor: colors.lime },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.black },
  buttons: { flexDirection: 'row', gap: 10 },
  cancel: { backgroundColor: colors.black },
  error: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.orange, textAlign: 'center' },
});
