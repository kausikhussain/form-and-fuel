'use client';

import {
  LOGO_CAR_ROOFLINE_POINTS,
  LOGO_ROOFLINE_PATH,
  LOGO_UNDER_LINE_POINTS,
  LOGO_UNDERLINE_PATH,
  LOGO_VIEWBOX,
  LOGO_WINDOW_ARC_POINTS,
  LOGO_WINDOW_PATH,
} from '@/data/logoPoints';

export function BaylineLogoMark({
  className,
  id,
}: {
  className?: string;
  id?: string;
}) {
  return (
    <svg
      id={id}
      className={className}
      viewBox={`0 0 ${LOGO_VIEWBOX.width} ${LOGO_VIEWBOX.height}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d={LOGO_ROOFLINE_PATH}
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={LOGO_WINDOW_PATH}
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={LOGO_UNDERLINE_PATH}
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="100"
        y="49"
        textAnchor="middle"
        fill="currentColor"
        fontSize="19.5"
        fontWeight="800"
        letterSpacing="2.4"
        style={{
          fontFamily: 'var(--font-display)',
          fontVariationSettings: '"wdth" 125',
          transform: 'skewX(-11deg)',
          transformOrigin: '100px 44px',
        }}
      >
        BAYLINE
      </text>
    </svg>
  );
}

export { LOGO_CAR_ROOFLINE_POINTS, LOGO_UNDER_LINE_POINTS, LOGO_WINDOW_ARC_POINTS };
