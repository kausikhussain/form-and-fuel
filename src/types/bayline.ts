export type CarId = 'sf90' | '911' | 'revuelto' | 'i8' | 'm2' | 'gt2' | 'chiron';

export type WallMode = 'match' | 'white' | 'stripes';

export type CameraViewId = 'three-quarter' | 'front' | 'side' | 'rear' | 'top';

export type SectionGround = 'dark' | 'light';

export type SectionId =
  | 'showroom'
  | 'race'
  | 'wind-tunnel'
  | 'stunts'
  | 'films'
  | 'all-seven'
  | 'book'
  | 'the-end';

export interface PaintOption {
  id: string;
  name: string;
  hex: string;
  lightHex: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  /** True only when the paint name corresponds to an OEM-published finish */
  official: boolean;
  /** Optional stripe-mask override flag for real drop-in GLB models */
  coversStripes?: boolean;
  note?: string;
}

export interface VehiclePhoto {
  role: 'hero' | 'alt1' | 'alt2' | 'rear' | 'interior';
  label: string;
  src: string;
  thumb: string;
  originalFile: string;
  artist: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  note?: string;
}

export interface AerodynamicSpec {
  metricType: 'downforce' | 'drag' | 'none';
  displayValue: string;
  label: string;
  caption: string;
  sourceUrl: string;
}

export interface CarSpec {
  id: CarId;
  bayIndex: number; // 1..7 inside hall
  heroSlot: number; // 0..6 left-to-right outside showroom
  maker: string;
  model: string;
  shortName: string;
  variant: string;
  fullDisplayLines: [string, string];
  generation: string;
  yearRange: string;
  description: string;
  category: string;
  engine: string;
  powerDisplay: string;
  powerPS: number;
  torqueDisplay: string;
  torqueNm: number;
  zeroToHundredDisplay: string;
  zeroToHundredSec: number;
  topSpeedDisplay: string;
  weightDisplay: string;
  dimensionsM: { length: number; width: number; height: number; wheelbase: number };
  dimensionsMmDisplay: string;
  aero: AerodynamicSpec;
  defaultPaintId: string;
  heroDefaultPaintId: string;
  racePaintId: string;
  allSevenPaintId: string;
  paints: PaintOption[];
  photos: VehiclePhoto[];
  hasStripesLivery?: boolean;
  modelCreditName: string;
  modelCreditUrl: string;
  modelStatus: 'PENDING_OEM_GLB' | 'LICENSED_GLB';
  modelLicense: string;
  assetPaths: {
    fullGlb: string;
    lightGlb: string;
    farGlb: string;
    shadowPng: string;
    sidePng: string;
  };
  sources: {
    label: string;
    url: string;
    verifiedDate: string;
  }[];
  raceColor: string;
}

export interface StuntCardData {
  num: string;
  id: string;
  title: string;
  caption: string;
  car: string;
  artist: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  ambient: string;
  card: string;
  phone: string;
  wide: string;
  tall: string;
  originalFile: string;
}

export interface FilmData {
  index: number;
  num: string;
  id: string;
  title: string;
  caption: string;
  source: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string;
  hd: string;
  sd: string;
  poster: string;
  duration: number;
}
