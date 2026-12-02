import Svg, { Circle, Path, Rect, type CommonPathProps } from 'react-native-svg';

/** Tasarımdaki çizgi ikonlar (24x24, stroke). Emoji ikon kullanılmaz. */
const icons = {
  home: () => <Path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  gallery: () => (
    <>
      <Rect x={3} y={3} width={18} height={18} rx={2} />
      <Circle cx={9} cy={9} r={2} />
      <Path d="m21 15-5-5L5 21" />
    </>
  ),
  bolt: () => <Path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  user: () => (
    <>
      <Circle cx={12} cy={8} r={4} />
      <Path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  plus: () => <Path d="M12 5v14M5 12h14" />,
  chevronRight: () => <Path d="m9 6 6 6-6 6" />,
  check: () => <Path d="m5 12.5 4.5 4.5L19 7.5" />,
  globe: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </>
  ),
};

export type IconName = keyof typeof icons;

type IconProps = {
  name: IconName;
  color: string;
  size?: number;
  strokeWidth?: number;
};

export function Icon({ name, color, size = 22, strokeWidth = 2 }: IconProps) {
  const Shape = icons[name];
  const stroke = {
    stroke: color,
    strokeWidth,
    fill: 'none',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } satisfies CommonPathProps;

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke} accessibilityElementsHidden importantForAccessibility="no">
      <Shape />
    </Svg>
  );
}
