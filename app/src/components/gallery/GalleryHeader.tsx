import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { upper } from '@/i18n';
import { colors, fonts } from '@/theme';

import { QuickEditCard } from './QuickEditCard';

type Stats = { shots: number; looks: number; used: number };

/** 07 üst kısım: ● MEMORY CARD / MY SHOTS + SHOTS · LOOKS · USED kutuları + hızlı düzenleme kartı. */
export function GalleryHeader({ stats }: { stats: Stats | undefined }) {
  const { t } = useTranslation();
  const empty = !stats || stats.shots + stats.used === 0;
  const valueColor = empty ? '#6E6E74' : colors.text;
  return (
    <View style={styles.root}>
      <View style={styles.titles}>
        <Text style={styles.kicker}>● {upper(t('gallery.kicker'))}</Text>
        <Text style={styles.title} accessibilityRole="header">
          {upper(t('gallery.title'))}
        </Text>
      </View>
      <View style={styles.stats}>
        <Stat label={t('gallery.statShots')} value={stats?.shots} color={valueColor} />
        <Stat label={t('gallery.statLooks')} value={stats?.looks} color={valueColor} />
        <Stat label={t('gallery.statUsed')} value={stats?.used} color={valueColor} bolt />
      </View>
      <QuickEditCard />
    </View>
  );
}

function Stat(props: { label: string; value: number | undefined; color: string; bolt?: boolean }) {
  const shown = props.value ?? 0;
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${props.label}: ${shown}`}>
      <Text style={styles.statLabel}>{upper(props.label)}</Text>
      <View style={styles.statValueRow}>
        {props.bolt ? <Icon name="bolt" size={15} color={props.color} /> : null}
        <Text style={[styles.statValue, { color: props.color }]}>{props.value === undefined ? '–' : shown}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 18 },
  titles: { gap: 4 },
  kicker: { fontFamily: fonts.label, fontSize: 14, lineHeight: 16, letterSpacing: 1.68, color: colors.lime },
  title: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 34, color: colors.text },
  stats: { flexDirection: 'row', gap: 8 },
  stat: {
    flex: 1,
    padding: 12,
    gap: 4,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statLabel: { fontFamily: fonts.label, fontSize: 13, lineHeight: 15, letterSpacing: 1.3, color: colors.textMuted },
  statValueRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statValue: { fontFamily: fonts.heading, fontSize: 20, lineHeight: 24 },
});
