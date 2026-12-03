import { useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AlertSheet, SheetTextButton } from '@/components/ui/AlertSheet';
import { Button } from '@/components/ui/Button';
import { DashedLine } from '@/components/ui/DashedLine';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { queryKeys } from '@/data/keys';
import { upper } from '@/i18n';
import { normalizeCode, type Redeemed, redeemCode, type RedeemError } from '@/lib/account';
import { getUserId } from '@/lib/session';
import { colors, fonts } from '@/theme';

const MIN_LENGTH = 4;
const MAX_LENGTH = 32;
const ERROR_BG = '#1C120D';
/** Bu uzunluğa kadar 32px sığar; daha uzun kodda yazı küçülür (en az 16px). */
const FIT_LENGTH = 9;

const codeFontSize = (length: number) =>
  length <= FIT_LENGTH ? 32 : Math.max(16, Math.floor((32 * FIT_LENGTH) / length));

/**
 * 09b · Kod gir → 09c · Krediler eklendi. Tek panel, içerik değişir (KARARLAR §5).
 * Klavye açıkken dışarı ilk dokunuş sadece klavyeyi kapatır.
 */
export function CodeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<RedeemError | null>(null);
  const [redeemed, setRedeemed] = useState<Redeemed | null>(null);

  const close = () => {
    if (busy) return;
    onClose();
    // Kapanış animasyonu bitince temizle (içerik kaymasın).
    setTimeout(() => {
      setCode('');
      setError(null);
      setRedeemed(null);
    }, 300);
  };

  const apply = async () => {
    if (busy || code.length < MIN_LENGTH) return;
    setBusy(true);
    setError(null);
    const result = await redeemCode(code);
    setBusy(false);
    if (!result.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(result.error);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    void queryClient.invalidateQueries({ queryKey: queryKeys.balance(getUserId()) });
    setRedeemed(result.redeemed);
  };

  return (
    <AlertSheet
      open={open}
      onClose={close}
      accessibilityLabel={t(redeemed ? 'code.addedTitle' : 'code.title')}
      keyboard={redeemed === null}
      gap={redeemed ? undefined : 16}
    >
      {redeemed ? (
        <CodeSuccess
          redeemed={redeemed}
          onStart={() => {
            close();
            router.navigate('/');
          }}
          onBack={close}
        />
      ) : (
        <>
          <View style={styles.head}>
            <View style={styles.headTexts}>
              <Text style={styles.kicker}>● {upper(t('code.kicker'))}</Text>
              <Text style={styles.title} accessibilityRole="header">
                {upper(t('code.title'))}
              </Text>
            </View>
            <Pressable
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              style={styles.close}
              hitSlop={6}
            >
              <Icon name="close" size={16} strokeWidth={2.2} color={colors.textMuted} />
            </Pressable>
          </View>

          <CodeField
            value={code}
            error={error !== null}
            onChange={(value) => {
              setCode(value);
              setError(null);
            }}
            onSubmit={() => void apply()}
          />

          {error ? (
            <View style={styles.message} accessibilityRole="alert">
              <Icon name="alertCircle" size={16} strokeWidth={2.2} color={colors.orange} />
              <Text style={[styles.messageText, styles.errorText]}>{t(`code.error.${error}`)}</Text>
            </View>
          ) : (
            <Text style={[styles.messageText, styles.hint]}>{t('code.hint')}</Text>
          )}

          <Button
            label={t('code.apply')}
            height={58}
            leading={busy ? <ActivityIndicator size="small" color={colors.textOnLime} /> : undefined}
            trailing={
              busy ? undefined : <Icon name="arrowRight" size={18} strokeWidth={2.4} color={colors.textOnLime} />
            }
            style={code.length < MIN_LENGTH && styles.disabled}
            onPress={() => void apply()}
          />
        </>
      )}
    </AlertSheet>
  );
}

type CodeFieldProps = { value: string; error: boolean; onChange: (value: string) => void; onSubmit: () => void };

/** Bilet biçimli kod alanı: solda kod, kesik çizginin sağında PASTE koçanı. */
function CodeField({ value, error, onChange, onSubmit }: CodeFieldProps) {
  const { t } = useTranslation();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const tint = error ? colors.orange : colors.lime;
  const fontSize = codeFontSize(value.length);

  const paste = async () => {
    const text = await Clipboard.getStringAsync();
    const code = normalizeCode(text).slice(0, MAX_LENGTH);
    if (code) {
      Haptics.selectionAsync();
      onChange(code);
    }
  };

  return (
    <View style={[styles.field, { borderColor: tint }, error && styles.fieldError]}>
      <Pressable style={styles.fieldMain} onPress={() => input.current?.focus()} accessible={false}>
        <Text style={styles.fieldLabel}>{upper(t('code.fieldLabel'))}</Text>
        <TextInput
          ref={input}
          value={value}
          onChangeText={(text) => onChange(normalizeCode(text).slice(0, MAX_LENGTH))}
          onSubmitEditing={onSubmit}
          autoFocus
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          spellCheck={false}
          returnKeyType="go"
          maxLength={MAX_LENGTH}
          keyboardAppearance="dark"
          selectionColor={tint}
          cursorColor={tint}
          accessibilityLabel={t('code.fieldLabel')}
          style={[styles.input, { fontSize, letterSpacing: fontSize * 0.12 }]}
        />
      </Pressable>
      <Pressable
        onPress={() => void paste()}
        accessibilityRole="button"
        accessibilityLabel={t('code.paste')}
        style={styles.stub}
      >
        <DashedLine vertical color="#2F2F34" style={styles.stubLine} />
        <View style={[styles.notch, styles.notchTop, { borderBottomColor: tint }]} />
        <View style={[styles.notch, styles.notchBottom, { borderTopColor: tint }]} />
        <Text style={styles.stubText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {upper(t('code.paste'))}
        </Text>
      </Pressable>
    </View>
  );
}

const BARCODE = [2, 4, 1, 3, 1, 4, 2, 1, 3, 2, 4, 1, 2] as const;

/** 09c · Eğik lime bilet + bakiye değişimi. */
function CodeSuccess({ redeemed, onStart, onBack }: { redeemed: Redeemed; onStart: () => void; onBack: () => void }) {
  const { t } = useTranslation();
  const withCredits = redeemed.credits > 0;
  return (
    <>
      <View style={styles.ticketArea}>
        <View style={styles.ticketShadow} />
        <View
          style={styles.ticket}
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('code.ticketLabel', { n: redeemed.credits, code: redeemed.code })}
        >
          <View style={styles.ticketMain}>
            <View style={styles.ticketTop}>
              <Text style={styles.ticketSmall}>{upper(`${t('code.codeLabel')} · ${redeemed.code}`)}</Text>
              <Text style={styles.ticketLogo}>Lumoz</Text>
            </View>
            <View style={styles.ticketValue}>
              <Text style={styles.ticketNumber}>{withCredits ? `+${redeemed.credits}` : '✓'}</Text>
              <Text style={styles.ticketUnit}>{upper(t(withCredits ? 'code.credits' : 'code.applied'))}</Text>
            </View>
            <View style={styles.ticketBottom}>
              {BARCODE.map((w, i) => (
                <View key={i} style={[styles.bar, { width: w }]} />
              ))}
              <Text style={styles.ticketNo}>NO. {String(redeemed.number).padStart(6, '0')}</Text>
            </View>
          </View>
          <View style={styles.ticketStub}>
            <DashedLine vertical color="rgba(11,11,12,0.45)" style={styles.stubLine} />
            <View style={[styles.ticketNotch, styles.ticketNotchTop]} />
            <View style={[styles.ticketNotch, styles.ticketNotchBottom]} />
            <Text style={styles.admit}>{upper(t('code.admit'))}</Text>
          </View>
        </View>
      </View>

      <View style={styles.successTexts}>
        <Text style={styles.successTitle} accessibilityRole="header">
          {upper(t(withCredits ? 'code.addedTitle' : 'code.appliedTitle'))}
        </Text>
        <Text style={styles.successText}>{t(withCredits ? 'code.addedText' : 'code.appliedText')}</Text>
      </View>

      {withCredits ? (
        <View
          style={styles.balance}
          accessible
          accessibilityLabel={t('code.balanceLabel', { from: redeemed.balanceBefore, to: redeemed.balanceAfter })}
        >
          <Text style={styles.balanceLabel}>{upper(t('code.credit'))}</Text>
          <View style={styles.balanceValues}>
            <Text style={[styles.balanceNumber, styles.balanceFrom]}>{redeemed.balanceBefore}</Text>
            <Icon name="arrowRight" size={16} strokeWidth={2.2} color={colors.textMuted} />
            <View style={styles.balanceTo}>
              <Icon name="bolt" size={14} color={colors.lime} filled />
              <Text style={[styles.balanceNumber, styles.lime]}>{redeemed.balanceAfter}</Text>
            </View>
          </View>
        </View>
      ) : null}

      <Button
        label={t('goldWelcome.start')}
        height={58}
        trailing={<Icon name="bolt" size={18} color={colors.textOnLime} filled />}
        onPress={onStart}
      />
      <View style={styles.back}>
        <SheetTextButton label={t('code.backToProfile')} onPress={onBack} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  headTexts: { gap: 4 },
  kicker: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56, color: colors.lime },
  title: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 26, letterSpacing: 0.48, color: colors.text },
  close: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    height: 96,
    borderRadius: 16,
    borderWidth: 1.5,
    backgroundColor: colors.black,
    flexDirection: 'row',
  },
  fieldError: { backgroundColor: ERROR_BG },
  fieldMain: { flex: 1, paddingTop: 14, paddingBottom: 14, paddingLeft: 16, justifyContent: 'space-between' },
  fieldLabel: { fontFamily: fonts.label, fontSize: 12, lineHeight: 14, letterSpacing: 1.68, color: colors.textMuted },
  input: {
    height: 38,
    paddingRight: 16,
    paddingVertical: 0,
    fontFamily: fonts.heading,
    color: colors.text,
  },
  stub: {
    width: 62,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Koçan çentikleri: panel renginde yarım daireler, alanın kenarına oturur.
  notch: {
    position: 'absolute',
    left: -12,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surface,
  },
  notchTop: { top: -12, borderBottomWidth: 1.5 },
  notchBottom: { bottom: -12, borderTopWidth: 1.5 },
  // "YAPIŞTIR" gibi uzun çeviriler koçana sığsın diye küçülür.
  stubText: {
    paddingHorizontal: 6,
    fontFamily: fonts.label,
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 1.2,
    color: colors.textMuted,
  },
  message: { marginTop: -4, flexDirection: 'row', alignItems: 'center', gap: 8 },
  messageText: { fontSize: 13.5, lineHeight: 19 },
  hint: { marginTop: -4, fontFamily: fonts.body, color: colors.textMuted },
  errorText: { flex: 1, fontFamily: fonts.bodyMedium, color: colors.orange },
  disabled: { opacity: 0.5 },
  ticketArea: { height: 236 },
  ticketShadow: {
    position: 'absolute',
    left: 22,
    right: 4,
    top: 16,
    height: 190,
    borderRadius: 18,
    backgroundColor: colors.black,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    transform: [{ rotate: '4deg' }],
  },
  ticket: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 24,
    height: 190,
    borderRadius: 18,
    backgroundColor: colors.lime,
    flexDirection: 'row',
    transform: [{ rotate: '-3deg' }],
    boxShadow: '0 20px 44px rgba(0,0,0,0.65)',
  },
  ticketMain: { flex: 1, paddingTop: 16, paddingHorizontal: 16, paddingBottom: 14, justifyContent: 'space-between' },
  ticketTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ticketSmall: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.56, color: colors.textOnLime },
  ticketLogo: { fontFamily: fonts.logo, fontSize: 17, lineHeight: 20, color: colors.textOnLime },
  // "+100" ve "CREDITS" taban çizgisinde hizalı (tasarımda alt kenarları aynı hizada).
  ticketValue: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  ticketNumber: {
    fontFamily: fonts.heading,
    fontSize: 84,
    // Tasarımda line-height 0.8 (67px): tam satır yüksekliği + negatif kenar boşluğu, çünkü
    // iOS satır yüksekliği yazı boyundan küçükse harfleri kutu içinde kaydırıyor.
    lineHeight: 84,
    // Kutu toplamı 67px; harfler tasarımdaki gibi kodla barkodun ortasına gelsin diye aşağı kaydırıldı.
    marginTop: 2,
    marginBottom: -19,
    letterSpacing: -1.68,
    color: colors.textOnLime,
  },
  ticketUnit: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 18, color: colors.textOnLime },
  ticketBottom: { height: 16, flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  bar: { height: '100%', backgroundColor: colors.black },
  ticketNo: {
    marginLeft: 8,
    fontFamily: fonts.label,
    fontSize: 11,
    lineHeight: 11,
    letterSpacing: 1.1,
    color: colors.textOnLime,
  },
  stubLine: { position: 'absolute', left: -1, top: 0, bottom: 0 },
  ticketStub: {
    width: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticketNotch: {
    position: 'absolute',
    left: -12,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surface,
  },
  ticketNotchTop: { top: -11 },
  ticketNotchBottom: { bottom: -11 },
  admit: {
    width: 170,
    textAlign: 'center',
    transform: [{ rotate: '90deg' }],
    fontFamily: fonts.label,
    fontSize: 14,
    lineHeight: 16,
    letterSpacing: 1.96,
    color: colors.textOnLime,
  },
  successTexts: { gap: 6 },
  successTitle: { fontFamily: fonts.heading, fontSize: 26, lineHeight: 28, letterSpacing: 0.52, color: colors.text },
  successText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  balance: {
    height: 56,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.black,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceLabel: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.3, color: colors.textMuted },
  balanceValues: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  balanceNumber: { fontFamily: fonts.label, fontSize: 18, lineHeight: 20 },
  balanceFrom: { color: colors.textMuted },
  balanceTo: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  lime: { color: colors.lime },
  back: { marginTop: -8 },
});
