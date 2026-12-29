import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { enqueueAssetTask, type AssetPriority } from '@/engine/assetQueue';
import type { CarMaterialSet } from '@/engine/materialSystem';
import type { CarSpec } from '@/types/bayline';

/**
 * Shared ref-counted GLB/GLTF asset loader for BAYLINE using local Draco decoders (/draco/).
 * Clones cached scenes with independent semantic materials per rig while cleanly
 * tracking cached template ref-counts and disposing per-instance cloned materials on tier swaps.
 */
const draco = new DRACOLoader();
draco.setDecoderPath('/draco/');

const loader = new GLTFLoader();
loader.setDRACOLoader(draco);

interface CacheEntry {
  promise: Promise<GLTF>;
  gltf: GLTF | null;
  refs: number;
  lastUsed: number;
  variant: 'full' | 'light' | 'far';
}

const gltfCache = new Map<string, CacheEntry>();
const origAssignedMap = new WeakMap<THREE.Mesh, THREE.Material | THREE.Material[]>();

function disposeMaterialAndTextures(m: THREE.Material): void {
  const std = m as THREE.MeshStandardMaterial;
  std.map?.dispose();
  std.normalMap?.dispose();
  std.roughnessMap?.dispose();
  std.metalnessMap?.dispose();
  std.aoMap?.dispose();
  std.emissiveMap?.dispose();
  m.dispose();
}

export function trimStaleHeavyCache(maxUnusedFull = 2): void {
  // Keep 'far' & 'light' ensemble assets resident; keep at most maxUnusedFull cached templates
  const unusedFull = [...gltfCache.entries()]
    .filter(([, e]) => e.variant === 'full' && e.refs <= 0 && e.gltf !== null)
    .sort((a, b) => a[1].lastUsed - b[1].lastUsed);
  while (unusedFull.length > maxUnusedFull) {
    const [url, entry] = unusedFull.shift()!;
    entry.gltf?.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m) disposeMaterialAndTextures(m);
        }
      }
    });
    gltfCache.delete(url);
  }
}

function acquireCachedGlb(
  url: string,
  variant: 'full' | 'light' | 'far',
  priority: AssetPriority = 2
): { promise: Promise<GLTF>; release: () => void } {
  let entry = gltfCache.get(url);
  if (!entry) {
    const created: CacheEntry = {
      promise: null as unknown as Promise<GLTF>,
      gltf: null,
      refs: 0,
      lastUsed: Date.now(),
      variant,
    };
    created.promise = enqueueAssetTask(url, priority, () => loader.loadAsync(url))
      .then((gltf) => {
        created.gltf = gltf;
        return gltf;
      })
      .catch((err) => {
        gltfCache.delete(url);
        throw err;
      });
    entry = created;
    gltfCache.set(url, entry);
  }
  entry.refs += 1;
  entry.lastUsed = Date.now();

  let released = false;
  return {
    promise: entry.promise,
    release: () => {
      if (released) return;
      released = true;
      const cur = gltfCache.get(url);
      if (cur) {
        cur.refs = Math.max(0, cur.refs - 1);
        cur.lastUsed = Date.now();
      }
      trimStaleHeavyCache();
    },
  };
}

export function getGlbUrl(spec: CarSpec, variant: 'full' | 'light' | 'far'): string {
  return variant === 'full'
    ? spec.assetPaths.fullGlb
    : variant === 'light'
      ? spec.assetPaths.lightGlb
      : spec.assetPaths.farGlb;
}

/**
 * Prefetch a car GLB into the shared ref-counted cache during P2/P3/P4 time
 * without blocking or attaching scene nodes yet.
 */
export function prefetchCarGlb(
  spec: CarSpec,
  variant: 'full' | 'light' | 'far',
  priority: AssetPriority = 3
): Promise<void> {
  const url = getGlbUrl(spec, variant);
  const existing = gltfCache.get(url);
  if (existing) {
    existing.lastUsed = Date.now();
    return existing.promise.then(() => undefined).catch(() => undefined);
  }
  const acq = acquireCachedGlb(url, variant, priority);
  return acq.promise
    .then(() => {
      // Keep cache entry resident with refs = 0 until acquired or trimmed
      acq.release();
    })
    .catch(() => {
      acq.release();
    });
}

export interface LoadedGlbController {
  scene: THREE.Group;
  setWheelsRoll: (spinRad: number, steerRad: number) => void;
  setPressureMode: (on: boolean) => void;
  dispose: () => void;
}

interface WheelPivot {
  pivot: THREE.Group;
  isFront: boolean;
}

function attachWheelPivots(root: THREE.Group): WheelPivot[] {
  root.updateMatrixWorld(true);
  const wheelMeshes: THREE.Mesh[] = [];

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    let chainNames = obj.name;
    let p: THREE.Object3D | null = obj.parent;
    for (let depth = 0; depth < 3 && p; depth++) {
      chainNames += ' ' + p.name;
      p = p.parent;
    }
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const matNames = mats.map((m) => m?.name || '').join(' ');
    const looksWheel = /wheel|tire|tyre|rim|brake|caliper|disc|sk_rim|sk_tyre|combined3dwheel|_3dwheel/i.test(
      `${chainNames} ${matNames}`
    );
    if (!looksWheel) return;

    const box = new THREE.Box3().setFromObject(obj);
    const sz = new THREE.Vector3();
    const ctr = new THREE.Vector3();
    box.getSize(sz);
    box.getCenter(ctr);
    const maxDim = Math.max(sz.x, sz.y, sz.z);
    if (maxDim > 0.05 && maxDim < 0.92 && ctr.y < 0.68 && Math.abs(ctr.x) > 0.5 && Math.abs(ctr.z) > 0.8) {
      wheelMeshes.push(obj);
    }
  });

  // Group nearby wheel sub-meshes into 4 corner pivots (FL, FR, RL, RR)
  const buckets = new Map<string, THREE.Mesh[]>();
  for (const m of wheelMeshes) {
    const box = new THREE.Box3().setFromObject(m);
    const ctr = new THREE.Vector3();
    box.getCenter(ctr);
    const key = `${ctr.x >= 0 ? 'R' : 'L'}_${ctr.z >= 0 ? 'F' : 'B'}`;
    const arr = buckets.get(key) || [];
    arr.push(m);
    buckets.set(key, arr);
  }

  const pivots: WheelPivot[] = [];
  for (const [key, list] of buckets) {
    const groupBox = new THREE.Box3();
    for (const m of list) groupBox.expandByObject(m);
    const size = new THREE.Vector3();
    groupBox.getSize(size);
    // Avoid whole-axle beams or oversized underbody parts
    if (size.x > 0.85 || size.z > 0.95) continue;

    const center = new THREE.Vector3();
    groupBox.getCenter(center);

    const pivot = new THREE.Group();
    pivot.name = `wheel_pivot_${key}`;
    root.worldToLocal(center);
    pivot.position.copy(center);
    root.add(pivot);

    for (const m of list) {
      pivot.attach(m);
    }
    pivots.push({ pivot, isFront: key.endsWith('_F') });
  }
  return pivots;
}

function bindRealGlbMaterials(
  root: THREE.Group,
  mats: CarMaterialSet
): { pressureEligible: THREE.Mesh[]; ownedMaterials: THREE.Material[] } {
  const pressureEligible: THREE.Mesh[] = [];
  const seenHead = new Set<THREE.Material>();
  const seenTail = new Set<THREE.Material>();
  const matCloneCache = new Map<THREE.Material, THREE.Material>();
  const ownedMaterials: THREE.Material[] = [];

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.castShadow = true;
    obj.receiveShadow = true;

    const origList = Array.isArray(obj.material) ? obj.material : [obj.material];
    const clonedList = origList.map((origMat) => {
      if (!origMat) return origMat;
      const mName = (origMat.name || '').toLowerCase();

      if (mName.endsWith('__paint') || obj.name.toLowerCase().endsWith('__paint')) {
        return mats.realPaint;
      }

      const cached = matCloneCache.get(origMat);
      if (cached) return cached;

      const cloned = origMat.clone();

      // Disable Three.js multi-pass transmission FBO so shared viewport/scissor rendering never conflicts or doubles passes
      if (cloned instanceof THREE.MeshPhysicalMaterial && cloned.transmission > 0) {
        cloned.transmission = 0;
        cloned.transparent = true;
        cloned.opacity = Math.min(0.46, cloned.opacity < 0.99 ? Math.max(0.24, cloned.opacity) : 0.36);
        cloned.roughness = 0.06;
        cloned.metalness = 0.25;
        cloned.envMapIntensity = 1.65;
        cloned.depthWrite = false;
      }

      // Normalize non-coat/non-glass GLTF trim from MeshPhysicalMaterial (KHR_materials_specular/ior)
      // to MeshStandardMaterial to avoid compiling dozens of redundant physical shader variants per car.
      if (
        cloned instanceof THREE.MeshPhysicalMaterial &&
        !mName.endsWith('__glass') &&
        cloned.clearcoat <= 0 &&
        cloned.sheen <= 0 &&
        cloned.iridescence <= 0 &&
        cloned.transmission <= 0 &&
        !cloned.transparent
      ) {
        const std = new THREE.MeshStandardMaterial({
          name: cloned.name,
          color: cloned.color,
          map: cloned.map,
          roughness: cloned.roughness,
          metalness: cloned.metalness,
          roughnessMap: cloned.roughnessMap,
          metalnessMap: cloned.metalnessMap,
          normalMap: cloned.normalMap,
          normalScale: cloned.normalScale,
          aoMap: cloned.aoMap,
          aoMapIntensity: cloned.aoMapIntensity,
          emissive: cloned.emissive,
          emissiveMap: cloned.emissiveMap,
          emissiveIntensity: cloned.emissiveIntensity,
          alphaMap: cloned.alphaMap,
          alphaTest: cloned.alphaTest,
          side: cloned.side,
          envMapIntensity: cloned.envMapIntensity,
        });
        cloned.dispose();
        if (mName.endsWith('__lamp_front')) {
          if (std.map && !std.emissiveMap) std.emissiveMap = std.map;
          std.emissive = new THREE.Color('#eef6ff');
          std.emissiveIntensity = mats.headlightsOn ? (std.emissiveMap ? 1.35 : 2.1) : 0.04;
          if (!seenHead.has(std)) {
            seenHead.add(std);
            mats.extraHeadlamps.push(std);
          }
        } else if (mName.endsWith('__lamp_rear')) {
          if (std.map && !std.emissiveMap) std.emissiveMap = std.map;
          std.emissive = new THREE.Color('#ff241a');
          std.emissiveIntensity = mats.headlightsOn ? (std.emissiveMap ? 1.35 : 2.0) : 0.14;
          if (!seenTail.has(std)) {
            seenTail.add(std);
            mats.extraTaillamps.push(std);
          }
        }
        matCloneCache.set(origMat, std);
        ownedMaterials.push(std);
        return std;
      }

      if (mName.endsWith('__lamp_front') && cloned instanceof THREE.MeshStandardMaterial) {
        if (cloned.map && !cloned.emissiveMap) {
          cloned.emissiveMap = cloned.map;
        }
        cloned.emissive = new THREE.Color('#eef6ff');
        cloned.emissiveIntensity = mats.headlightsOn ? (cloned.emissiveMap ? 1.35 : 2.1) : 0.04;
        if (!seenHead.has(cloned)) {
          seenHead.add(cloned);
          mats.extraHeadlamps.push(cloned);
        }
      } else if (mName.endsWith('__lamp_rear') && cloned instanceof THREE.MeshStandardMaterial) {
        if (cloned.map && !cloned.emissiveMap) {
          cloned.emissiveMap = cloned.map;
        }
        cloned.emissive = new THREE.Color('#ff241a');
        cloned.emissiveIntensity = mats.headlightsOn ? (cloned.emissiveMap ? 1.35 : 2.0) : 0.14;
        if (!seenTail.has(cloned)) {
          seenTail.add(cloned);
          mats.extraTaillamps.push(cloned);
        }
      } else if (mName.endsWith('__glass') && cloned instanceof THREE.MeshStandardMaterial) {
        cloned.envMapIntensity = 1.65;
        cloned.roughness = Math.min(cloned.roughness, 0.12);
        cloned.transparent = true;
        cloned.depthWrite = false;
      }

      matCloneCache.set(origMat, cloned);
      ownedMaterials.push(cloned);
      return cloned;
    });

    obj.material = Array.isArray(obj.material) ? clonedList : clonedList[0];
    origAssignedMap.set(obj, obj.material);

    const hasGlass = clonedList.some(
      (m) => m instanceof THREE.Material && ((m.name || '').toLowerCase().endsWith('__glass') || (m as THREE.MeshStandardMaterial).transparent)
    );
    if (!hasGlass) {
      pressureEligible.push(obj);
    }
  });

  return { pressureEligible, ownedMaterials };
}

export async function loadExternalCarGlb(
  spec: CarSpec,
  variant: 'full' | 'light' | 'far',
  mats: CarMaterialSet,
  priority?: AssetPriority
): Promise<LoadedGlbController> {
  const url = getGlbUrl(spec, variant);
  const resolvedPriority: AssetPriority =
    priority ?? (variant === 'far' ? 0 : variant === 'light' ? 2 : 1);

  const acq = acquireCachedGlb(url, variant, resolvedPriority);
  let gltf: GLTF;
  try {
    gltf = await acq.promise;
  } catch (err) {
    acq.release();
    throw err;
  }

  const scene = gltf.scene.clone(true);
  const { pressureEligible, ownedMaterials } = bindRealGlbMaterials(scene, mats);
  const wheelPivots = attachWheelPivots(scene);

  return {
    scene,
    setWheelsRoll: (spinRad: number, steerRad: number) => {
      for (const wp of wheelPivots) {
        wp.pivot.rotation.order = 'YXZ';
        wp.pivot.rotation.y = wp.isFront ? steerRad : 0;
        wp.pivot.rotation.x = spinRad;
      }
    },
    setPressureMode: (on: boolean) => {
      for (const mesh of pressureEligible) {
        if (on) {
          mesh.material = mats.pressure;
        } else {
          const orig = origAssignedMap.get(mesh);
          if (orig) mesh.material = orig;
        }
      }
    },
    dispose: () => {
      for (const m of ownedMaterials) {
        const idxHead = mats.extraHeadlamps.indexOf(m as THREE.MeshStandardMaterial);
        if (idxHead !== -1) mats.extraHeadlamps.splice(idxHead, 1);
        const idxTail = mats.extraTaillamps.indexOf(m as THREE.MeshStandardMaterial);
        if (idxTail !== -1) mats.extraTaillamps.splice(idxTail, 1);
        m.dispose();
      }
      acq.release();
    },
  };
}
