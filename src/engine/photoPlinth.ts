import * as THREE from 'three';
import { createContactShadowTexture } from '@/engine/materialSystem';
import type { CarId, CarSpec, PaintOption } from '@/types/bayline';

/**
 * Architectural Photographic Exhibition Monolith.
 * Replaces procedural fake car meshes under BAYLINE's Absolute No-Dummy Policy:
 * renders each exact vehicle's verified CC-licensed high-resolution photograph
 * on a sleek brushed-graphite museum display panel with backlit accent edge,
 * real contact shadow, and crisp floor mirror reflections until OEM GLB files
 * are installed in public/models/.
 */

const textureLoader = new THREE.TextureLoader();
const texCache = new Map<string, THREE.Texture>();

function getPhotoTexture(url: string): THREE.Texture {
  const cached = texCache.get(url);
  if (cached) return cached;
  const tex = textureLoader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(url, tex);
  return tex;
}

export interface PhotoPlinthRig {
  id: CarId;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  frameMat: THREE.MeshStandardMaterial;
  photoMat: THREE.MeshBasicMaterial;
  accentMat: THREE.MeshBasicMaterial;
  shadowPlane: THREE.Mesh;
  materials: {
    targetPaintColor: THREE.Color;
    paintUniforms: { uPaintColor: { value: THREE.Color }; uWallColor: { value: THREE.Color } };
    headlightsOn: boolean;
    pressureMode: boolean;
  };
  setPressureMode: (on: boolean) => void;
  setWheelsRoll: (spinRad: number, steerRad: number) => void;
  setBodyPitchRoll: (pitchRad: number, rollRad: number, heaveM?: number) => void;
  dispose: () => void;
}

export function buildPhotoPlinth(
  car: CarSpec,
  initialPaint: PaintOption,
  orientation: 'front' | 'flat' = 'front',
  scaleFactor = 1.0
): PhotoPlinthRig {
  const root = new THREE.Group();
  root.name = `plinth_${car.id}`;
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const panelW = (orientation === 'flat' ? 2.45 : 3.55) * scaleFactor;
  const panelH = (orientation === 'flat' ? 4.35 : 2.13) * scaleFactor;
  const depth = 0.045 * scaleFactor;

  const photoUrl = car.photos[0]?.src ?? '';
  const photoTex = getPhotoTexture(photoUrl);

  const frameMat = new THREE.MeshStandardMaterial({
    color: '#11151b',
    metalness: 0.72,
    roughness: 0.34,
  });

  const accentMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(initialPaint.lightHex),
  });

  const photoMat = new THREE.MeshBasicMaterial({
    map: photoTex,
    color: new THREE.Color('#ffffff'),
  });

  if (orientation === 'flat') {
    // Sleek museum deck slab lying flat for top-down All Seven aerial exhibition
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(panelW + 0.14, 0.08, panelH + 0.14),
      frameMat
    );
    chassis.position.y = 0.05;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    bodyGroup.add(chassis);

    const topPhoto = new THREE.Mesh(new THREE.PlaneGeometry(panelW, panelH), photoMat);
    topPhoto.rotation.x = -Math.PI / 2;
    topPhoto.position.y = 0.095;
    bodyGroup.add(topPhoto);

    const edgeBar = new THREE.Mesh(new THREE.BoxGeometry(panelW, 0.03, 0.06), accentMat);
    edgeBar.position.set(0, 0.095, panelH * 0.5 + 0.02);
    bodyGroup.add(edgeBar);
  } else {
    // Ultra-slim frameless studio monolith (zero bulky TV bezel)
    const baseY = panelH * 0.5 + 0.08;
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(panelW + 0.04, panelH + 0.04, depth),
      frameMat
    );
    housing.position.set(0, baseY, 0);
    housing.castShadow = true;
    housing.receiveShadow = true;
    bodyGroup.add(housing);

    // Front & rear photographic faces (exact real CC-licensed vehicle photo!)
    const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(panelW, panelH), photoMat);
    frontFace.position.set(0, baseY, depth * 0.5 + 0.003);
    bodyGroup.add(frontFace);

    const backFace = new THREE.Mesh(new THREE.PlaneGeometry(panelW, panelH), photoMat);
    backFace.rotation.y = Math.PI;
    backFace.position.set(0, baseY, -(depth * 0.5 + 0.003));
    bodyGroup.add(backFace);

    // Crisp illuminated ground line matching vehicle paint/bay accent colour
    const lightStrip = new THREE.Mesh(
      new THREE.BoxGeometry(panelW, 0.032, depth + 0.015),
      accentMat
    );
    lightStrip.position.set(0, 0.045, 0);
    bodyGroup.add(lightStrip);
  }

  // Soft floor contact shadow
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(panelW * 1.25, orientation === 'flat' ? panelH * 1.15 : 1.9),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.008;
  root.add(shadowPlane);

  const materials = {
    targetPaintColor: new THREE.Color(initialPaint.hex),
    paintUniforms: {
      uPaintColor: { value: new THREE.Color(initialPaint.hex) },
      uWallColor: { value: new THREE.Color(initialPaint.lightHex) },
    },
    headlightsOn: true,
    pressureMode: false,
  };

  return {
    id: car.id,
    root,
    bodyGroup,
    frameMat,
    photoMat,
    accentMat,
    shadowPlane,
    materials,
    setPressureMode: (on: boolean) => {
      materials.pressureMode = on;
      // Never fake-recolor a real vehicle photo as CFD pressure; dim slightly behind overlay note
      photoMat.color.set(on ? '#a4b4cc' : '#ffffff');
    },
    setWheelsRoll: () => {
      // No fake wheels on photographic monoliths
    },
    setBodyPitchRoll: (pitchRad: number, rollRad: number, heaveM = 0) => {
      bodyGroup.rotation.x = pitchRad;
      bodyGroup.rotation.z = rollRad;
      bodyGroup.position.y = heaveM;
    },
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      frameMat.dispose();
      photoMat.dispose();
      accentMat.dispose();
    },
  };
}
