import { CARS } from '@/data/cars';
import type { CarId, CameraViewId, SectionGround, SectionId, WallMode } from '@/types/bayline';

export type QualityTier = 'high' | 'balanced' | 'efficient';

export interface BaylineState {
  preloaderDone: boolean;
  loadProgress: number; // 0..1
  loadedCarsCount: number; // 0..7
  showroomOpened: boolean;
  openingProgress: number; // 0..1 during 7.2s timeline
  activeBayIndex: number; // 0 = door, 1..7 = cars, 8 = far end
  inspectorCarId: CarId | null;
  inspectorView: CameraViewId;
  wallMode: WallMode;
  headlightsOn: boolean;
  paintsByCar: Record<CarId, string>;
  windTunnelCarId: CarId;
  showPressure: boolean;
  bookingCarId: CarId;
  bookingIssued: boolean;
  bookingDriver: string;
  finaleCarId: CarId;
  lettersDown: number;
  activeSection: SectionId;
  activeSectionProgress: number; // 0..1
  headerGround: SectionGround;
  soundEnabled: boolean;
  reducedMotion: boolean;
  webglAvailable: boolean;
  revRpm: number; // 0..7000
  qualityTier: QualityTier;
}

type Listener = () => void;

const initialPaints: Record<CarId, string> = Object.fromEntries(
  CARS.map((c) => [c.id, c.defaultPaintId])
) as Record<CarId, string>;

const state: BaylineState = {
  preloaderDone: false,
  loadProgress: 0,
  loadedCarsCount: 0,
  showroomOpened: false,
  openingProgress: 0,
  activeBayIndex: 0,
  inspectorCarId: null,
  inspectorView: 'three-quarter',
  wallMode: 'match',
  headlightsOn: true,
  paintsByCar: initialPaints,
  windTunnelCarId: 'sf90',
  showPressure: false,
  bookingCarId: 'gt2',
  bookingIssued: false,
  bookingDriver: '',
  finaleCarId: 'gt2',
  lettersDown: 0,
  activeSection: 'showroom',
  activeSectionProgress: 0,
  headerGround: 'dark',
  soundEnabled: false,
  reducedMotion: false,
  webglAvailable: true,
  revRpm: 3000,
  qualityTier: 'high',
};

const listeners = new Set<Listener>();

export function getState(): Readonly<BaylineState> {
  return state;
}

export function setState(patch: Partial<BaylineState>): void {
  let changed = false;
  for (const k of Object.keys(patch) as (keyof BaylineState)[]) {
    if (!Object.is(state[k], patch[k])) {
      (state as unknown as Record<string, unknown>)[k] = patch[k];
      changed = true;
    }
  }
  if (changed) {
    listeners.forEach((l) => l());
  }
}

export function setCarPaint(carId: CarId, paintId: string): void {
  if (state.paintsByCar[carId] === paintId) return;
  state.paintsByCar = { ...state.paintsByCar, [carId]: paintId };
  listeners.forEach((l) => l());
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Subscribe only when a derived slice changes, preventing cascading React
 * re-renders across unrelated store patches (scroll progress, counters, etc.).
 */
export function subscribeSelector<T>(
  selector: (s: Readonly<BaylineState>) => T,
  onChange: (value: T, prev: T) => void,
  eq: (a: T, b: T) => boolean = Object.is
): () => void {
  let prev = selector(state);
  return subscribe(() => {
    const next = selector(state);
    if (!eq(prev, next)) {
      const old = prev;
      prev = next;
      onChange(next, old);
    }
  });
}
