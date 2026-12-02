import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { DiscardEditsSheet } from '@/components/edit/DiscardEditsSheet';
import { EditedCanvas } from '@/components/edit/EditedCanvas';
import { Editor } from '@/components/edit/Editor';
import { useImageExport } from '@/components/shoot/useShotExport';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { type Adjustments, adjustmentsSignature, countChanges } from '@/lib/edit/adjustments';
import { exportEdited, localEditSourcesQuery } from '@/lib/edit/sources';
import { useShootDraft } from '@/lib/shoot/draft';
import { colors, fonts } from '@/theme';

/** AI'sız düzenlemede orijinal ve "sonuç" aynı fotoğraf; oran önemsiz. */
const FULL = 100;

/**
 * Hızlı düzenleme (AI'sız): galerideki "Edit a photo" kartından telefondaki bir fotoğraf
 * seçilir, 06e ile aynı 8 ayar uygulanır, SAVE telefona kaydeder. Sunucuya hiçbir şey
 * gitmez, kredi harcanmaz, My shots'a girmez; kaydedilmemiş düzenleme çıkarken sorulur.
 */
export default function QuickEditScreen() {
  const params = useLocalSearchParams<{ uri: string; width: string; height: string }>();
  const { t } = useTranslation();
  const setPhoto = useShootDraft((s) => s.setPhoto);
  const width = Number(params.width) || 0;
  const height = Number(params.height) || 0;

  const [adjustments, setAdjustments] = useState<Adjustments>({});
  // Kaydedilmemiş düzenlemeyle çıkılacaksa önce sorulur; onaylanınca bu iş yapılır.
  const [pendingExit, setPendingExit] = useState<(() => void) | null>(null);
  const sources = useQuery(localEditSourcesQuery(params.uri, width, height));
  const { saved, working, save, sheets } = useImageExport({
    ready: !!sources.data,
    exportKey: adjustmentsSignature(adjustments),
    render: () => {
      if (!sources.data) throw new Error('not_ready');
      return exportEdited('edit', sources.data, { strength: FULL, adjustments });
    },
  });

  const unsaved = countChanges(adjustments) > 0 && !saved;
  const exit = (action: () => void) => (unsaved ? setPendingExit(() => action) : action());

  // AI görünümü orijinal fotoğrafa uygulanır. Düzenleyici kapanıp yerine görünümler listesi
  // açılır (modalın üstüne kart gibi açılmasın).
  const tryAiLook = () => {
    setPhoto({ uri: params.uri, width, height, inputPath: null });
    router.replace('/looks');
  };

  return (
    <View style={styles.root}>
      <Editor
        adjustments={adjustments}
        onChange={setAdjustments}
        renderPhoto={(shown) => (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Image source={{ uri: params.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
            {sources.data ? <EditedCanvas sources={sources.data} strength={FULL} adjustments={shown} /> : null}
          </View>
        )}
        loading={sources.isLoading}
        failed={sources.isError}
        onRetry={() => void sources.refetch()}
        onClose={() => exit(() => router.back())}
        action={
          <Button
            label={t(saved ? 'result.saved' : 'result.save')}
            height={44}
            leading={
              working === 'save' ? (
                <ActivityIndicator size="small" color={colors.black} />
              ) : saved ? (
                <Icon name="check" size={16} color={colors.black} />
              ) : undefined
            }
            onPress={() => void save()}
            style={styles.headerButton}
          />
        }
        footer={
          <Pressable
            onPress={() => exit(tryAiLook)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.tryAi, pressed && styles.pressed]}
          >
            <Icon name="bolt" size={18} color={colors.lime} />
            <Text style={styles.tryAiText}>{t('quickEdit.tryAi')}</Text>
          </Pressable>
        }
      />
      <DiscardEditsSheet
        open={pendingExit !== null}
        onClose={() => setPendingExit(null)}
        onDiscard={() => {
          pendingExit?.();
          setPendingExit(null);
        }}
      />
      {sheets}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  headerButton: { paddingHorizontal: 16, borderRadius: 12 },
  tryAi: {
    height: 52,
    marginTop: 'auto',
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#2F2F34',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tryAiText: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 18, color: colors.text },
  pressed: { opacity: 0.85 },
});
