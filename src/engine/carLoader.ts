import installedManifest from '../../public/models/installed.json';
import * as THREE from 'three';
import { CAR_BY_ID, getCarPaint } from '@/data/cars';
import type { AssetPriority } from '@/engine/assetQueue';
import { loadExternalCarGlb, type LoadedGlbController } from '@/engine/gltfDropIn';
import {
  createCarMaterialSet,
  createContactShadowTexture,
  type CarMaterialSet,
} from '@/engine/materialSystem';
import { buildPhotoPlinth, type PhotoPlinthRig } from '@/engine/photoPlinth';
import type { CarId } from '@/types/bayline';

export type RigTier = 'far' | 'light' | 'full';
const TIER_RANK: Record<RigTier, number> = { far: 0, light: 1, full: 2 };

export interface CarRig {
  id: CarId;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  accentMat: THREE.MeshBasicMaterial;
  shadowPlane: THREE.Mesh;
  materials: CarMaterialSet;
  isGlbLoaded: boolean;
  currentTier: RigTier;
  ready: Promise<void>;
  upgradeTier: (
    targetTier: RigTier,
    priority?: AssetPriority,
    prewarmCtx?: { renderer: THREE.WebGLRenderer; camera: THREE.Camera; scene: THREE.Scene },
    onUpgraded?: (rig: CarRig) => void
  ) => Promise<void>;
  downgradeTier: (targetTier: 'far' | 'light') => Promise<void>;
  setPressureMode: (on: boolean) => void;
  setWheelsRoll: (spinRad: number, steerRad: number) => void;
  setBodyPitchRoll: (pitchRad: number, rollRad: number, heaveM?: number) => void;
  dispose: () => void;
}

const installedMap = (installedManifest.installed ?? {}) as Record<
  string,
  { full: string; light: string; far: string; bytes: number }
>;

export function isRealGlbInstalled(carId: CarId): boolean {
  return Boolean(installedMap[carId]);
}

/**
 * Genuine 3D Vehicle Rig Factory supporting P0-P4 progressive LOD handover:
 *   - Can start in ultra-light `far` tier (~100-240 KB, 0 trim textures) for instant Hero first frame,
 *   - Upgrades cleanly in place to `light` (hall ensemble) or `full` (inspector close-up)
 *     after async shader compilation (`compileAsync`) with zero camera/position jump.
 */
export function createCarRig(
  carId: CarId,
  paintOverrideId?: string,
  orientation: 'front' | 'flat' = 'front',
  scaleFactor = 1.0,
  glbTier: RigTier = 'light',
  onLoaded?: (rig: CarRig) => void,
  initialPriority?: AssetPriority
): CarRig {
  const spec = CAR_BY_ID[carId];
  const paint = getCarPaint(spec, paintOverrideId ?? spec.defaultPaintId);

  if (!isRealGlbInstalled(carId)) {
    const plinth: PhotoPlinthRig = buildPhotoPlinth(spec, paint, orientation, scaleFactor);
    const wrapped: CarRig = {
      id: spec.id,
      root: plinth.root,
      bodyGroup: plinth.bodyGroup,
      accentMat: plinth.accentMat,
      shadowPlane: plinth.shadowPlane,
      materials: createCarMaterialSet(spec, paint),
      isGlbLoaded: false,
      currentTier: glbTier,
      ready: Promise.resolve(),
      upgradeTier: async () => {},
      downgradeTier: async () => {},
      setPressureMode: plinth.setPressureMode,
      setWheelsRoll: plinth.setWheelsRoll,
      setBodyPitchRoll: plinth.setBodyPitchRoll,
      dispose: plinth.dispose,
    };
    onLoaded?.(wrapped);
    return wrapped;
  }

  const root = new THREE.Group();
  root.name = `car_${spec.id}`;
  const bodyGroup = new THREE.Group();
  bodyGroup.scale.setScalar(scaleFactor);
  root.add(bodyGroup);

  const mats = createCarMaterialSet(spec, paint);
  const accentMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(paint.lightHex) });

  // Soft floor contact shadow sized proportionally to the car's verified footprint
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(spec.dimensionsM.width * 1.25 * scaleFactor, spec.dimensionsM.length * 1.12 * scaleFactor),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.008;
  root.add(shadowPlane);

  let controller: LoadedGlbController | null = null;
  let pendingPressure = false;
  let lastSpinRad = 0;
  let lastSteerRad = 0;
  let disposed = false;
  let targetTier: RigTier = glbTier;
  let inFlightUpgrade: Promise<void> | null = null;
  let inFlightTier: RigTier = glbTier;

  const swapController = (nextCtrl: LoadedGlbController, tier: RigTier) => {
    const prev = controller;
    if (prev) {
      bodyGroup.remove(prev.scene);
      prev.dispose();
    }
    controller = nextCtrl;
    bodyGroup.add(nextCtrl.scene);
    nextCtrl.setWheelsRoll(lastSpinRad, lastSteerRad);
    if (pendingPressure) {
      nextCtrl.setPressureMode(true);
    }
    rig.currentTier = tier;
    rig.isGlbLoaded = true;
  };

  const rig: CarRig = {
    id: spec.id,
    root,
    bodyGroup,
    accentMat,
    shadowPlane,
    materials: mats,
    isGlbLoaded: false,
    currentTier: glbTier,
    ready: Promise.resolve(),
    upgradeTier: async (nextTier, priority = 2, prewarmCtx, onUpgraded) => {
      if (disposed) return;
      if (rig.isGlbLoaded && TIER_RANK[nextTier] <= TIER_RANK[rig.currentTier]) {
        return;
      }
      if (inFlightUpgrade && TIER_RANK[inFlightTier] >= TIER_RANK[nextTier]) {
        return inFlightUpgrade;
      }
      targetTier = nextTier;
      inFlightTier = nextTier;
      const p = loadExternalCarGlb(spec, nextTier, mats, priority)
        .then(async (nextCtrl) => {
          if (disposed || TIER_RANK[nextTier] < TIER_RANK[targetTier]) {
            nextCtrl.dispose();
            return;
          }
          const renderer = prewarmCtx?.renderer as
            | (THREE.WebGLRenderer & {
                compileAsync?: (o: THREE.Object3D, c: THREE.Camera, s?: THREE.Scene) => Promise<unknown>;
              })
            | undefined;
          if (renderer && prewarmCtx && typeof renderer.compileAsync === 'function') {
            await renderer.compileAsync(nextCtrl.scene, prewarmCtx.camera, prewarmCtx.scene).catch(() => {});
          }
          if (disposed) {
            nextCtrl.dispose();
            return;
          }
          swapController(nextCtrl, nextTier);
          onUpgraded?.(rig);
        })
        .catch((err) => {
          if ((err as { name?: string })?.name !== 'AbortError') {
            console.warn(`[Bayline] Failed to upgrade GLB (${nextTier}) for ${carId}:`, err);
          }
        })
        .finally(() => {
          if (inFlightUpgrade === p) inFlightUpgrade = null;
        });
      inFlightUpgrade = p;
      return p;
    },
    downgradeTier: async (nextTier) => {
      if (disposed || TIER_RANK[nextTier] >= TIER_RANK[rig.currentTier]) return;
      targetTier = nextTier;
      const ctrl = await loadExternalCarGlb(spec, nextTier, mats, 4).catch(() => null);
      if (!ctrl || disposed || targetTier !== nextTier) {
        ctrl?.dispose();
        return;
      }
      swapController(ctrl, nextTier);
    },
    setPressureMode: (on: boolean) => {
      pendingPressure = on;
      mats.pressureMode = on;
      controller?.setPressureMode(on);
    },
    setWheelsRoll: (spinRad: number, steerRad: number) => {
      lastSpinRad = spinRad;
      lastSteerRad = steerRad;
      controller?.setWheelsRoll(spinRad, steerRad);
    },
    setBodyPitchRoll: (pitchRad: number, rollRad: number, heaveM = 0) => {
      bodyGroup.rotation.x = pitchRad;
      bodyGroup.rotation.z = rollRad;
      bodyGroup.position.y = heaveM;
    },
    dispose: () => {
      disposed = true;
      controller?.dispose();
      controller = null;
      shadowPlane.geometry.dispose();
      (shadowPlane.material as THREE.Material).dispose();
      accentMat.dispose();
      mats.paint.dispose();
      mats.realPaint.dispose();
      mats.pressure.dispose();
    },
  };

  rig.ready = loadExternalCarGlb(spec, glbTier, mats, initialPriority)
    .then((ctrl) => {
      if (disposed) {
        ctrl.dispose();
        return;
      }
      swapController(ctrl, glbTier);
      onLoaded?.(rig);
    })
    .catch((err) => {
      console.warn(`[Bayline] Failed to load GLB for ${carId}:`, err);
    });

  return rig;
}
