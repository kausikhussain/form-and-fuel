import { getState, setState, type QualityTier } from '@/state/store';

export interface QualityPreset {
  tier: QualityTier;
  maxDpr: number;
  shadowMapEnabled: boolean;
  mirrorEnabled: boolean;
  windParticles: number;
  raceParticles: number;
  maxDecodeConcurrency: number;
}

export const QUALITY_PRESETS: Record<QualityTier, QualityPreset> = {
  high: {
    tier: 'high',
    maxDpr: 2.0,
    shadowMapEnabled: true,
    mirrorEnabled: true,
    windParticles: 340,
    raceParticles: 40,
    maxDecodeConcurrency: 2,
  },
  balanced: {
    tier: 'balanced',
    maxDpr: 1.5,
    shadowMapEnabled: true,
    mirrorEnabled: true,
    windParticles: 240,
    raceParticles: 26,
    maxDecodeConcurrency: 2,
  },
  efficient: {
    tier: 'efficient',
    maxDpr: 1.15,
    shadowMapEnabled: false,
    mirrorEnabled: true,
    windParticles: 150,
    raceParticles: 16,
    maxDecodeConcurrency: 1,
  },
};

export function detectInitialQualityTier(): QualityTier {
  if (typeof window === 'undefined') return 'high';
  try {
    const saved = window.localStorage.getItem('bayline_quality_tier') as QualityTier | null;
    if (saved && saved in QUALITY_PRESETS) return saved;
  } catch {}

  const touch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;

  if (touch || mem <= 4 || cores <= 4) {
    return touch && mem <= 3 ? 'efficient' : 'balanced';
  }
  return 'high';
}

export function getActiveQualityPreset(): QualityPreset {
  return QUALITY_PRESETS[getState().qualityTier] ?? QUALITY_PRESETS.high;
}

export function setQualityTier(tier: QualityTier): void {
  setState({ qualityTier: tier });
  try {
    window.localStorage.setItem('bayline_quality_tier', tier);
  } catch {}
}
