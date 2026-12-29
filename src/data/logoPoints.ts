/**
 * Single source of truth for the original BAYLINE one-line car silhouette logo.
 * Shared between the Web Worker preloader canvas and the header SVG so the
 * opening car parks seamlessly onto the header mark with zero shape mismatch.
 * Coordinate space: 0..200 x 0..56 (viewBox="0 0 200 56").
 */
export const LOGO_VIEWBOX = { width: 200, height: 56 } as const;

export const LOGO_CAR_ROOFLINE_POINTS: ReadonlyArray<readonly [number, number]> = [
  [8, 34],
  [14, 24],
  [28, 19],
  [44, 15],
  [58, 9],
  [76, 6],
  [98, 5.5],
  [118, 7],
  [136, 11],
  [152, 16],
  [168, 19],
  [184, 23],
  [192, 30],
  [188, 35],
];

export const LOGO_UNDER_LINE_POINTS: ReadonlyArray<readonly [number, number]> = [
  [6, 35],
  [26, 35],
  [31, 29],
  [41, 29],
  [46, 35],
  [150, 35],
  [155, 29],
  [165, 29],
  [170, 35],
  [193, 35],
];

export const LOGO_WINDOW_ARC_POINTS: ReadonlyArray<readonly [number, number]> = [
  [54, 16],
  [70, 10.5],
  [96, 9.5],
  [118, 11],
  [136, 16],
];

export function pointsToSvgPath(pts: ReadonlyArray<readonly [number, number]>): string {
  if (pts.length === 0) return '';
  const [x0, y0] = pts[0];
  let d = `M ${x0} ${y0}`;
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i];
    d += ` L ${x} ${y}`;
  }
  return d;
}

export const LOGO_ROOFLINE_PATH = pointsToSvgPath(LOGO_CAR_ROOFLINE_POINTS);
export const LOGO_UNDERLINE_PATH = pointsToSvgPath(LOGO_UNDER_LINE_POINTS);
export const LOGO_WINDOW_PATH = pointsToSvgPath(LOGO_WINDOW_ARC_POINTS);
