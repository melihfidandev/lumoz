import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '@/theme';

type BottomFadeProps = {
  /** Tasarım: alt barlı sekmelerde 150 (siyah %62'de tam), liste ekranlarında 90 (%85). */
  height: number;
  solidAt: number;
};

/** İçeriği alttan siyaha eriten şerit. Dokunmaları engellemez. */
export function BottomFade({ height, solidAt }: BottomFadeProps) {
  return (
    <View pointerEvents="none" style={[styles.root, { height }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.black} stopOpacity={0} />
            <Stop offset={solidAt} stopColor={colors.black} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#fade)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
