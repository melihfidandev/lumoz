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
  arrowLeft: () => <Path d="M19 12H5M12 19l-7-7 7-7" />,
  arrowRight: () => <Path d="M5 12h14M12 5l7 7-7 7" />,
  arrowsHorizontal: () => <Path d="m9 6-6 6 6 6M15 6l6 6-6 6" />,
  close: () => <Path d="M18 6 6 18M6 6l12 12" />,
  search: () => (
    <>
      <Circle cx={11} cy={11} r={7} />
      <Path d="m20 20-3.5-3.5" />
    </>
  ),
  searchEmpty: () => (
    <>
      <Circle cx={11} cy={11} r={7} />
      <Path d="m20 20-3.5-3.5M8.5 11h5" />
    </>
  ),
  /** Kart kalbi (kaydet). Dolu hâli için `filled`. */
  heart: () => (
    <Path d="M12 21s-7.5-4.6-9.3-9.4C1.4 8 3.6 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.7 1.2-1.6 2.8-2.7 4.8-2.7 3.6 0 5.8 3.5 4.5 7.1C19.5 16.4 12 21 12 21z" />
  ),
  /** Detay ekranındaki üst bar kalbi (tasarımda farklı çizim). */
  heartOutline: () => <Path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />,
  camera: () => (
    <>
      <Path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z" />
      <Circle cx={12} cy={13} r={4} />
    </>
  ),
  wifiOff: () => <Path d="M2 8.8a15 15 0 0 1 4.2-2.6M10.7 5.1A15 15 0 0 1 22 8.8M5 12.5a10 10 0 0 1 3.7-2.2M15 10.6a10 10 0 0 1 4 1.9M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18" />,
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
  /** Çizgi yerine dolu çizim (dolu kalp, kredi şimşeği). */
  filled?: boolean;
};

export function Icon({ name, color, size = 22, strokeWidth = 2, filled = false }: IconProps) {
  const Shape = icons[name];
  const stroke = filled
    ? ({ fill: color, stroke: 'none' } satisfies CommonPathProps)
    : ({
        stroke: color,
        strokeWidth,
        fill: 'none',
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      } satisfies CommonPathProps);

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke} accessibilityElementsHidden importantForAccessibility="no">
      <Shape />
    </Svg>
  );
}
