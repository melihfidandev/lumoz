import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomFade } from '@/components/ui/BottomFade';
import { Icon, type IconName } from '@/components/ui/Icon';
import { colors, radius, size, space } from '@/theme';

/** Sekme route adı → ikon. Sıra: sol iki sekme, ortada "+", sağ iki sekme. */
const tabIcons: Record<string, IconName> = {
  index: 'home',
  gallery: 'gallery',
  credits: 'bolt',
  profile: 'user',
};

/**
 * Alt bar (seçenek G): tek hap bar, ortada bardan taşan lime "+" karesi.
 * Aktif sekme = krem daire + siyah ikon.
 */
export function TabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const half = Math.ceil(state.routes.length / 2);

  const tabs = state.routes.map((route, index) => {
    const focused = state.index === index;
    const onPress = () => {
      if (focused) return;
      Haptics.selectionAsync();
      navigateToTab(route.key);
    };
    return (
      <Pressable
        key={route.key}
        onPress={onPress}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={descriptors[route.key]?.options.title}
        style={[styles.tab, focused && styles.tabActive]}
      >
        <Icon name={tabIcons[route.name] ?? 'home'} color={focused ? colors.black : colors.textMuted} />
      </Pressable>
    );
  });

  return (
    <>
      {/* İçerik barın arkasında siyaha erir (tasarım: 150px, %62'de tam siyah). */}
      <BottomFade height={150} solidAt={0.62} />
      <View style={[styles.bar, { bottom: Math.max(insets.bottom, space.xxl) }]}>
        <View style={styles.row}>
          {tabs.slice(0, half)}
          <View style={styles.centerGap} />
          {tabs.slice(half)}
        </View>
        {/* Bar genişliğinde ayrı katman: "+" her zaman barın tam ortasında kalır. */}
        <View style={styles.plusLayer} pointerEvents="box-none">
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push('/new-shot');
            }}
            accessibilityRole="button"
            accessibilityLabel={t('tabs.newShot')}
            style={styles.plus}
          >
            <Icon name="plus" size={28} strokeWidth={2.6} color={colors.black} />
          </Pressable>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    height: size.tabBarHeight,
    borderRadius: size.tabBarHeight / 2,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    boxShadow: '0 12px 32px rgba(0,0,0,0.6)',
  },
  row: {
    flex: 1,
    paddingHorizontal: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tab: {
    width: size.tabItem,
    height: size.tabItem,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: { backgroundColor: colors.cream },
  centerGap: { width: size.shutterButton },
  plusLayer: {
    position: 'absolute',
    top: -28,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  plus: {
    width: size.shutterButton,
    height: size.shutterButton,
    borderRadius: 22,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 12px 28px rgba(0,0,0,0.65)',
  },
});
