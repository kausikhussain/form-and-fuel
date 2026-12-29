/**
 * Unified named exports matching the BAYLINE engine architecture specification.
 * All responsibilities execute through one single fixed WebGL canvas (baylineEngine)
 * with zero duplicate RAF loops or secondary renderers.
 */
import { createCarRig } from '@/engine/carLoader';
import { baylineEngine, type EngineContext, type ScenePaneHandle } from '@/engine/engineCore';
import { loadExternalCarGlb } from '@/engine/gltfDropIn';
import {
  applySuffixMaterials,
  createCarMaterialSet,
  createContactShadowTexture,
  createStudioEnvMap,
} from '@/engine/materialSystem';
import { scrollDirector } from '@/lib/scrollDirector';

export const RendererManager = {
  init: (canvas: HTMLCanvasElement, reducedMotion: boolean) => baylineEngine.init(canvas, reducedMotion),
  getContext: (): EngineContext | null => baylineEngine.getContext(),
};

export const SceneManager = {
  register: (pane: ScenePaneHandle) => baylineEngine.registerPane(pane),
  unregister: (id: string) => baylineEngine.unregisterPane(id),
  get: (id: string) => baylineEngine.getPane(id),
};

export const CameraManager = {
  scrollToId: (id: string, offset = 0) => scrollDirector.scrollToId(id, offset),
  scrollToY: (y: number, immediate = false) => scrollDirector.scrollToY(y, immediate),
};

export const AssetManager = {
  createDisplayRig: createCarRig,
  loadExternalCarGlb,
};

export const MaterialManager = {
  createCarMaterialSet,
  applySuffixMaterials,
  createContactShadowTexture,
  createStudioEnvMap,
};

export const FrameScheduler = {
  initClock: (reducedMotion: boolean) => scrollDirector.init(reducedMotion),
  pauseScroll: () => scrollDirector.pause(),
  resumeScroll: () => scrollDirector.resume(),
};

export const VisibilityManager = {
  isPaneVisible: (id: string) => baylineEngine.getPane(id)?.isVisible ?? false,
};

export const QualityManager = {
  readTelemetry: () => {
    if (typeof window === 'undefined') return null;
    const eng = (window as unknown as { __baylineEngine?: { getStats: () => unknown } }).__baylineEngine;
    return eng?.getStats() ?? null;
  },
};

export const LifecycleManager = {
  destroy: () => {
    scrollDirector.destroy();
    baylineEngine.destroy();
  },
};
