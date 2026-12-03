import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Line } from 'react-native-svg';

type DashedLineProps = {
  vertical?: boolean;
  color: string;
  thickness?: number;
  dash?: [number, number];
  style?: ViewStyle;
};

/**
 * Kesik çizgi (bilet koçanı, plan kartı ayracı). RN'de kesikli kenar çizgisi sadece dört
 * kenarda birden çalıştığı için SVG ile çizilir; ebeveyni boyunca uzar.
 */
export function DashedLine({ vertical = false, color, thickness = 2, dash = [5, 4], style }: DashedLineProps) {
  const half = thickness / 2;
  return (
    <View
      pointerEvents="none"
      style={[vertical ? { width: thickness, alignSelf: 'stretch' } : { height: thickness }, styles.root, style]}
    >
      <Svg width="100%" height="100%">
        <Line
          x1={vertical ? half : 0}
          y1={vertical ? 0 : half}
          x2={vertical ? half : '100%'}
          y2={vertical ? '100%' : half}
          stroke={color}
          strokeWidth={thickness}
          strokeDasharray={dash}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ root: { overflow: 'hidden' } });
