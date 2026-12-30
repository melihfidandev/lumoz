import Svg, { Circle, Ellipse, Path, Rect, type CommonPathProps } from 'react-native-svg';

const GRAIN_DOTS = [
  [5, 5, 1.4],
  [12, 4, 1],
  [19, 6, 1.4],
  [7, 11, 1],
  [14, 10, 1.4],
  [20, 13, 1],
  [4, 17, 1.4],
  [11, 16, 1],
  [17, 19, 1.4],
  [9, 21, 1],
] as const;

/**
 * Tasarımdaki çizgi ikonlar (24x24, stroke). Emoji ikon kullanılmaz.
 * Dolu parçalar `currentColor` kullanır (Svg'nin `color`'ı = ikon rengi).
 */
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
  wifiOff: () => (
    <Path d="M2 8.8a15 15 0 0 1 4.2-2.6M10.7 5.1A15 15 0 0 1 22 8.8M5 12.5a10 10 0 0 1 3.7-2.2M15 10.6a10 10 0 0 1 4 1.9M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18" />
  ),
  /** Seçim listesi tiki (ListRow) dışında kalan iki tasarım tiki. */
  tick: () => <Path d="M20 6 9 17l-5-5" />,
  tickBold: () => <Path d="m5 12 5 5 9-10" />,
  cameraOff: () => (
    <>
      <Path d="M9.5 4h5l2 3h3a1 1 0 0 1 1 1v9.5M17.5 20H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h3" />
      <Path d="M14.8 14.8A4 4 0 0 1 9.2 9.2" />
      <Path d="m3 3 18 18" />
    </>
  ),
  eyeOff: () => (
    <>
      <Path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-2.6 3.4M6.6 6.6C3.9 8.3 2.5 12 2.5 12S6 19 12 19a9.6 9.6 0 0 0 5.4-1.6" />
      <Path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" />
    </>
  ),
  flip: () => <Path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 3v5h5M4 13a8 8 0 0 0 14.3 4.9L20 16M20 21v-5h-5" />,
  sliders: () => (
    <>
      <Path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" />
      <Circle cx={15} cy={6} r={2} />
      <Circle cx={9} cy={12} r={2} />
      <Circle cx={17} cy={18} r={2} />
    </>
  ),
  share: () => <Path d="M4 12v8h16v-8M12 3v13M7 8l5-5 5 5" />,
  trash: () => <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  flag: () => <Path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  /** "More options" (07b): üç nokta. */
  more: () => (
    <>
      <Circle cx={5} cy={12} r={1} />
      <Circle cx={12} cy={12} r={1} />
      <Circle cx={19} cy={12} r={1} />
    </>
  ),
  download: () => <Path d="M12 3v12M7 10l5 5 5-5M5 21h14" />,
  /** Tekrar dene (saat yönünde). */
  retry: () => <Path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" />,
  /** Kredi iadesi (saat yönünün tersine). */
  refund: () => <Path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />,
  /** Kredi paketi (08 HISTORY). */
  pack: () => (
    <>
      <Path d="M3 7l9-4 9 4-9 4z" />
      <Path d="M3 7v10l9 4 9-4V7M12 11v10" />
    </>
  ),
  /** Ödeme kartı (10f). */
  card: () => (
    <>
      <Rect x={2.5} y={5} width={19} height={14} rx={2.5} />
      <Path d="M2.5 10h19M6 15h4" />
    </>
  ),
  /** Hesabı buluta bağla (09 kartı, 09d). */
  cloudUp: () => (
    <>
      <Path d="M7 18a5 5 0 0 1-.6-9.96A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z" />
      <Path d="M12 16v-5M9.5 13.5 12 11l2.5 2.5" />
    </>
  ),
  /** "Use a code" bileti. */
  ticket: () => (
    <>
      <Path d="M5 6h10a1.5 1.5 0 0 0 3 0h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-1a1.5 1.5 0 0 0-3 0H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
      <Path d="M16.5 9.5v1.2M16.5 12v1.2M16.5 14.5v0.4" />
    </>
  ),
  /** Dış bağlantı ↗ (web sayfası, mağaza ayarları). */
  external: () => <Path d="M7 17 17 7M9 7h8v8" />,
  alertCircle: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 7.5v5.5M12 16.5v.01" />
    </>
  ),
  info: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 11v6M12 7.5v.01" />
    </>
  ),
  /** Efekt ipucu. */
  bulb: () => (
    <>
      <Path d="M9 18h6M10 21h4" />
      <Path d="M12 3a6 6 0 0 0-3.7 10.7c.7.6 1.2 1.4 1.2 2.3h5c0-.9.5-1.7 1.2-2.3A6 6 0 0 0 12 3z" />
    </>
  ),
  clock: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 7v5l3 2" />
    </>
  ),
  /** 11a güncelleme. */
  arrowUpCircle: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 16V8M8.5 11.5 12 8l3.5 3.5" />
    </>
  ),
  /** 11b bakım. */
  wrench: () => (
    <>
      <Path d="M14.7 6.3a4 4 0 0 0 5 5l-8.4 8.4a2.1 2.1 0 0 1-3-3z" />
      <Path d="M14.7 6.3 17 4l3 3-2.3 2.3" />
    </>
  ),
  /** Hesap silme (10c). */
  userX: () => (
    <>
      <Circle cx={10} cy={8} r={4} />
      <Path d="M3 21a7 7 0 0 1 12.5-4.3M16 16l5 5M21 16l-5 5" />
    </>
  ),
  /** Apple logosu (dolu çizilir). */
  apple: () => (
    <Path d="M16.37 12.6c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.64.8-3.33.8-.69 0-1.75-.78-2.88-.76-1.48.02-2.85.86-3.61 2.19-1.54 2.67-.39 6.62 1.11 8.79.73 1.06 1.6 2.25 2.75 2.21 1.1-.04 1.52-.71 2.85-.71 1.33 0 1.71.71 2.88.69 1.19-.02 1.94-1.08 2.67-2.14.84-1.23 1.19-2.42 1.21-2.48-.03-.01-2.32-.89-2.35-3.55zM14.2 6.15c.61-.74 1.02-1.76.91-2.78-.88.04-1.94.59-2.57 1.32-.56.65-1.06 1.69-.93 2.69.98.08 1.98-.5 2.59-1.23z" />
  ),
  /** Bulunamadı (10a-2). */
  searchMinus: () => (
    <>
      <Circle cx={11} cy={11} r={7} />
      <Path d="m20 20-4-4M8.5 11h5" />
    </>
  ),
  globe: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </>
  ),
  // 06e Edit ayarları
  exposure: () => (
    <>
      <Circle cx={12} cy={12} r={4} />
      <Path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  contrast: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
    </>
  ),
  saturation: () => <Path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />,
  warmth: () => (
    <>
      <Path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z" />
      <Path d="M12 9v7" />
    </>
  ),
  grain: () => (
    <>
      {GRAIN_DOTS.map(([cx, cy, r]) => (
        <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />
      ))}
    </>
  ),
  vignette: () => (
    <>
      <Rect x={3} y={4} width={18} height={16} rx={3} />
      <Ellipse cx={12} cy={12} rx={5} ry={4} />
    </>
  ),
  fade: () => (
    <>
      <Path d="M4 6h16" />
      <Path d="M4 10h16" opacity={0.75} />
      <Path d="M4 14h16" opacity={0.5} />
      <Path d="M4 18h16" opacity={0.25} />
    </>
  ),
  glow: () => (
    <Path
      d="M12 2c.5 5 2.5 7.5 8 10-5.5 2.5-7.5 5-8 10-.5-5-2.5-7.5-8-10 5.5-2.5 7.5-5 8-10z"
      fill="currentColor"
      stroke="none"
    />
  ),
  /** 06e HOLD (orijinalle karşılaştır). */
  compare: () => (
    <>
      <Rect x={3} y={4} width={18} height={16} rx={2} />
      <Path d="M12 4v16" />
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
    <Svg
      width={size}
      height={size}
      color={color}
      viewBox="0 0 24 24"
      {...stroke}
      accessibilityElementsHidden
      importantForAccessibility="no"
    >
      <Shape />
    </Svg>
  );
}
