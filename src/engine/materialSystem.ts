import * as THREE from 'three';
import type { CarSpec, PaintOption } from '@/types/bayline';

/**
 * Shared BAYLINE material-suffix system & shading-map paint multiplier.
 * Implements pseudocode #6 (paint over shading texture with alpha masks:
 * solid = paint, ~0.63 = stripe, 0 = badge) and #7 (shared material by suffix).
 */

export interface CarMaterialSet {
  paint: THREE.MeshPhysicalMaterial;
  realPaint: THREE.MeshPhysicalMaterial;
  glass: THREE.MeshPhysicalMaterial;
  alloy: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  carbon: THREE.MeshStandardMaterial;
  interior: THREE.MeshStandardMaterial;
  caliper: THREE.MeshStandardMaterial;
  headlamp: THREE.MeshStandardMaterial;
  taillamp: THREE.MeshStandardMaterial;
  accentBlue: THREE.MeshStandardMaterial;
  pressure: THREE.ShaderMaterial;
  extraHeadlamps: THREE.MeshStandardMaterial[];
  extraTaillamps: THREE.MeshStandardMaterial[];
  paintUniforms: {
    uPaintColor: { value: THREE.Color };
    uWallColor: { value: THREE.Color };
    uWallIntensity: { value: number };
    uCoverStripes: { value: number };
  };
  targetPaintColor: THREE.Color;
  targetMetalness: number;
  targetRoughness: number;
  targetClearcoat: number;
  targetCoverStripes: number;
  headlightsOn: boolean;
  pressureMode: boolean;
}

/** Generate a neutral shading + panel-gap map with alpha masking for stripes & badges */
function createShadingMap(car: CarSpec): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base white shading (alpha 255 = pure paintable body)
  ctx.fillStyle = 'rgba(246,246,248,1)';
  ctx.fillRect(0, 0, size, size);

  // Subtle vertical ambient shading (darker lower sill, bright beltline crest)
  const vGrad = ctx.createLinearGradient(0, 0, 0, size);
  vGrad.addColorStop(0.0, 'rgba(255,255,255,0.22)');
  vGrad.addColorStop(0.45, 'rgba(245,245,248,0.0)');
  vGrad.addColorStop(0.82, 'rgba(180,184,192,0.18)');
  vGrad.addColorStop(1.0, 'rgba(110,115,125,0.34)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, size, size);

  // Crisp subtle automotive shut lines / panel seams
  ctx.strokeStyle = 'rgba(32, 36, 44, 0.55)';
  ctx.lineWidth = 2;
  // Door seam vertical lines in UV space
  for (const u of [0.28, 0.58, 0.72]) {
    ctx.beginPath();
    ctx.moveTo(u * size, size * 0.15);
    ctx.lineTo(u * size, size * 0.88);
    ctx.stroke();
  }
  // Hood & rear clam seam curves
  ctx.strokeStyle = 'rgba(35, 38, 46, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.34);
  ctx.lineTo(size, size * 0.34);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, size * 0.72);
  ctx.lineTo(size, size * 0.72);
  ctx.stroke();

  // Optional tri-color Motorsport diagonal livery encoded as stripe pixels (alpha ~0.63 -> 161)
  if (car.hasStripesLivery) {
    ctx.save();
    ctx.translate(size * 0.35, size * 0.52);
    ctx.rotate(-0.48);
    const stripes: [string, number][] = [
      ['#00a6e8', -38],
      ['#1a429c', -8],
      ['#d61f26', 22],
    ];
    for (const [col, offset] of stripes) {
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.63;
      ctx.fillRect(-size, offset, size * 2, 24);
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Generate a soft radial rectangular floor contact shadow texture */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, h * 0.44);
  grad.addColorStop(0.0, 'rgba(0, 0, 0, 0.85)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.52)');
  grad.addColorStop(0.85, 'rgba(0, 0, 0, 0.16)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.save();
  ctx.scale(1, h / w);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(w / 2, w / 2, w * 0.47, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Build shared environment PMREM map programmatically (dark studio ceiling light strips) */
export function createStudioEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#0c1118');

  // Overhead V-like linear softboxes
  const stripGeo = new THREE.PlaneGeometry(18, 1.4);
  const brightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, 4.7, 5.2), side: THREE.DoubleSide });
  const warmMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.5, 2.8), side: THREE.DoubleSide });
  const blueMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.1, 2.6), side: THREE.DoubleSide });

  for (let i = -2; i <= 2; i++) {
    const m = new THREE.Mesh(stripGeo, i === 0 ? brightMat : warmMat);
    m.position.set(i * 4.5, 9, 0);
    m.rotation.x = Math.PI / 2;
    m.rotation.z = 0.2;
    envScene.add(m);
  }
  const sideA = new THREE.Mesh(new THREE.PlaneGeometry(24, 5), blueMat);
  sideA.position.set(-14, 3, 0);
  sideA.rotation.y = Math.PI / 2;
  envScene.add(sideA);

  const sideB = new THREE.Mesh(new THREE.PlaneGeometry(24, 5), warmMat);
  sideB.position.set(14, 3, 0);
  sideB.rotation.y = -Math.PI / 2;
  envScene.add(sideB);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshBasicMaterial({ color: '#141923', side: THREE.DoubleSide })
  );
  floor.position.y = -4;
  floor.rotation.x = -Math.PI / 2;
  envScene.add(floor);

  const rt = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  return rt.texture;
}

export function createCarMaterialSet(car: CarSpec, initialPaint: PaintOption): CarMaterialSet {
  const shadingMap = createShadingMap(car);
  const paintUniforms = {
    uPaintColor: { value: new THREE.Color(initialPaint.hex) },
    uWallColor: { value: new THREE.Color(initialPaint.lightHex) },
    uWallIntensity: { value: 0.28 },
    uCoverStripes: { value: initialPaint.coversStripes ? 1.0 : 0.0 },
  };

  // Paint physical material with custom onBeforeCompile multiplier & wall bounce reflection
  const paint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffffff'),
    map: shadingMap,
    metalness: initialPaint.metalness,
    roughness: initialPaint.roughness,
    clearcoat: initialPaint.clearcoat,
    clearcoatRoughness: 0.08,
    reflectivity: 1.0,
    envMapIntensity: 1.35,
    side: THREE.DoubleSide,
  });

  paint.onBeforeCompile = (shader) => {
    shader.uniforms.uPaintColor = paintUniforms.uPaintColor;
    shader.uniforms.uWallColor = paintUniforms.uWallColor;
    shader.uniforms.uWallIntensity = paintUniforms.uWallIntensity;
    shader.uniforms.uCoverStripes = paintUniforms.uCoverStripes;

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uPaintColor;
        uniform vec3 uWallColor;
        uniform float uWallIntensity;
        uniform float uCoverStripes;`
      )
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec4 sampledDiffuseColor = texture2D( map, vMapUv );
          // Alpha convention: solid (>0.85) = paintable, ~0.63 = stripe, ~0 = badge
          float isStripe = smoothstep(0.42, 0.55, sampledDiffuseColor.a) * (1.0 - smoothstep(0.75, 0.90, sampledDiffuseColor.a));
          float isBadge = 1.0 - smoothstep(0.1, 0.35, sampledDiffuseColor.a);
          vec3 painted = uPaintColor * sampledDiffuseColor.rgb;
          vec3 kept = sampledDiffuseColor.rgb;
          vec3 mixed = mix(painted, kept, isStripe * (1.0 - uCoverStripes));
          mixed = mix(mixed, kept, isBadge);
          diffuseColor.rgb *= mixed;
          diffuseColor.a = 1.0;
        #else
          diffuseColor.rgb *= uPaintColor;
        #endif`
      )
      .replace(
        '#include <dithering_fragment>',
        `// Subtle light-wall Fresnel bounce so car bodywork echoes its bay colour
        float bayFresnel = pow(1.0 - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 3.0);
        gl_FragColor.rgb += uWallColor * bayFresnel * uWallIntensity * 0.32;
        #include <dithering_fragment>`
      );
  };
  paint.customProgramCacheKey = () => 'bayline-paint-v1';

  // Clean untextured automotive clearcoat paint material for genuine external GLBs
  const realPaint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffffff'),
    metalness: initialPaint.metalness,
    roughness: initialPaint.roughness,
    clearcoat: initialPaint.clearcoat,
    clearcoatRoughness: 0.06,
    reflectivity: 1.0,
    envMapIntensity: 1.48,
    side: THREE.DoubleSide,
  });

  realPaint.onBeforeCompile = (shader) => {
    shader.uniforms.uPaintColor = paintUniforms.uPaintColor;
    shader.uniforms.uWallColor = paintUniforms.uWallColor;
    shader.uniforms.uWallIntensity = paintUniforms.uWallIntensity;

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uPaintColor;
        uniform vec3 uWallColor;
        uniform float uWallIntensity;`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        diffuseColor.rgb *= uPaintColor;`
      )
      .replace(
        '#include <dithering_fragment>',
        `float bayFresnel = pow(1.0 - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 3.0);
        gl_FragColor.rgb += uWallColor * bayFresnel * uWallIntensity * 0.28;
        #include <dithering_fragment>`
      );
  };
  realPaint.customProgramCacheKey = () => 'bayline-real-paint-v1';

  const glass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0c131d'),
    metalness: 0.25,
    roughness: 0.05,
    transparent: true,
    opacity: 0.86,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.8,
    side: THREE.DoubleSide,
  });

  const alloy = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#a4acb8'),
    metalness: 0.9,
    roughness: 0.24,
    envMapIntensity: 1.4,
  });

  const rubber = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#141619'),
    metalness: 0.05,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });

  const carbon = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#181b20'),
    metalness: 0.42,
    roughness: 0.36,
    envMapIntensity: 1.0,
  });

  const interior = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1f2228'),
    metalness: 0.08,
    roughness: 0.78,
  });

  const caliperColor =
    car.id === 'gt2' ? '#b8e000' :
    car.id === 'i8' ? '#1c8ce6' :
    car.id === 'm2' ? '#1c69d4' :
    '#d92424';

  const caliper = new THREE.MeshStandardMaterial({
    color: new THREE.Color(caliperColor),
    metalness: 0.45,
    roughness: 0.32,
  });

  const headlamp = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#eef6ff'),
    emissive: new THREE.Color('#d8ebff'),
    emissiveIntensity: 3.2,
    roughness: 0.1,
    metalness: 0.2,
  });

  const taillamp = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ff3b30'),
    emissive: new THREE.Color('#ff1c1c'),
    emissiveIntensity: 2.6,
    roughness: 0.15,
    metalness: 0.1,
  });

  const accentBlue = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1c8ce6'),
    emissive: new THREE.Color('#1276c9'),
    emissiveIntensity: 0.65,
    metalness: 0.4,
    roughness: 0.28,
  });

  // Illustrative pressure shader for Wind Tunnel (09-pressure.jpg)
  const halfLen = car.dimensionsM.length * 0.5;
  const halfW = car.dimensionsM.width * 0.5;
  const height = car.dimensionsM.height;
  const pressure = new THREE.ShaderMaterial({
    uniforms: {
      uHalfLen: { value: halfLen },
      uHalfW: { value: halfW },
      uHeight: { value: height },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vLocalPos;
      varying vec3 vLocalNorm;
      varying vec3 vViewPos;
      varying vec3 vViewNorm;
      void main() {
        vLocalPos = position;
        vLocalNorm = normalize(normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vViewNorm = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uHalfLen;
      uniform float uHalfW;
      uniform float uHeight;
      uniform float uTime;
      varying vec3 vLocalPos;
      varying vec3 vLocalNorm;
      varying vec3 vViewPos;
      varying vec3 vViewNorm;
      void main() {
        // Stagnation pressure on front-facing surfaces (+Z forward)
        float frontDot = clamp(vLocalNorm.z, -1.0, 1.0);
        float noseBand = smoothstep(0.25, 0.96, vLocalPos.z / max(uHalfLen, 0.1));
        float push = max(0.0, frontDot) * (0.35 + 0.65 * noseBand);
        // Windscreen / wing / side scoop push
        float upDot = clamp(vLocalNorm.y, -1.0, 1.0);
        float roofAccel = smoothstep(uHeight * 0.45, uHeight * 0.98, vLocalPos.y) * max(0.0, upDot);
        float sideAccel = smoothstep(uHalfW * 0.62, uHalfW * 1.0, abs(vLocalPos.x)) * (1.0 - abs(frontDot));
        float rearWake = smoothstep(0.35, 0.98, -vLocalPos.z / max(uHalfLen, 0.1)) * 0.55;
        float pull = clamp(roofAccel * 0.85 + sideAccel * 0.55 + rearWake * 0.45, 0.0, 1.0);

        // Net signed pressure index (-1 pull blue, 0 neutral pale, +1 push red)
        float cp = clamp(push * 1.35 - pull * 0.95, -1.0, 1.0);
        vec3 blue = vec3(0.08, 0.42, 0.98);
        vec3 neutral = vec3(0.84, 0.87, 0.92);
        vec3 red = vec3(0.95, 0.16, 0.12);
        vec3 col = cp >= 0.0 ? mix(neutral, red, cp) : mix(neutral, blue, -cp);

        // Crisp subtle contour lines & Fresnel rim
        float contour = smoothstep(0.92, 0.99, abs(sin(vLocalPos.y * 16.0))) * 0.14;
        float fresnel = pow(1.0 - clamp(abs(dot(normalize(vViewNorm), normalize(vViewPos))), 0.0, 1.0), 2.2);
        float light = 0.55 + 0.45 * max(0.0, dot(normalize(vViewNorm), normalize(vec3(0.3, 0.8, 0.5))));
        gl_FragColor = vec4(col * light + fresnel * vec3(0.55, 0.72, 1.0) * 0.35 + contour * vec3(0.1), 0.94);
      }
    `,
    transparent: true,
  });

  return {
    paint,
    realPaint,
    glass,
    alloy,
    rubber,
    carbon,
    interior,
    caliper,
    headlamp,
    taillamp,
    accentBlue,
    pressure,
    extraHeadlamps: [],
    extraTaillamps: [],
    paintUniforms,
    targetPaintColor: new THREE.Color(initialPaint.hex),
    targetMetalness: initialPaint.metalness,
    targetRoughness: initialPaint.roughness,
    targetClearcoat: initialPaint.clearcoat,
    targetCoverStripes: initialPaint.coversStripes ? 1.0 : 0.0,
    headlightsOn: true,
    pressureMode: false,
  };
}

export function setMaterialTargetPaint(mats: CarMaterialSet, paint: PaintOption, wallHex?: string): void {
  mats.targetPaintColor.set(paint.hex);
  mats.targetMetalness = paint.metalness;
  mats.targetRoughness = paint.roughness;
  mats.targetClearcoat = paint.clearcoat;
  mats.targetCoverStripes = paint.coversStripes ? 1.0 : 0.0;
  if (wallHex) {
    mats.paintUniforms.uWallColor.value.set(wallHex);
  }
}

export function setMaterialHeadlights(mats: CarMaterialSet, on: boolean): void {
  mats.headlightsOn = on;
  mats.headlamp.emissiveIntensity = on ? 3.2 : 0.08;
  mats.taillamp.emissiveIntensity = on ? 2.6 : 0.25;
  for (const m of mats.extraHeadlamps) {
    m.emissiveIntensity = on ? (m.emissiveMap ? 1.35 : 2.1) : 0.04;
  }
  for (const m of mats.extraTaillamps) {
    m.emissiveIntensity = on ? (m.emissiveMap ? 1.35 : 2.0) : 0.14;
  }
}

export function stepCarMaterials(mats: CarMaterialSet, dt: number): void {
  const k = Math.min(1, dt * 6.5);
  mats.paintUniforms.uPaintColor.value.lerp(mats.targetPaintColor, k);
  mats.paint.metalness += (mats.targetMetalness - mats.paint.metalness) * k;
  mats.paint.roughness += (mats.targetRoughness - mats.paint.roughness) * k;
  mats.paint.clearcoat += (mats.targetClearcoat - mats.paint.clearcoat) * k;
  mats.realPaint.metalness = mats.paint.metalness;
  mats.realPaint.roughness = mats.paint.roughness;
  mats.realPaint.clearcoat = mats.paint.clearcoat;
  mats.paintUniforms.uCoverStripes.value += (mats.targetCoverStripes - mats.paintUniforms.uCoverStripes.value) * k;
}

/**
 * Bind shared materials to any loaded external GLB using the BAYLINE suffix convention:
 * __paint, __clear, __alloy, __rubber, __emissive, __carbon, __interior
 */
export function applySuffixMaterials(root: THREE.Object3D, mats: CarMaterialSet): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const name = obj.name.toLowerCase();
    if (name.endsWith('__paint')) {
      obj.material = mats.paint;
    } else if (name.endsWith('__clear') || name.endsWith('__glass')) {
      obj.material = mats.glass;
    } else if (name.endsWith('__alloy') || name.endsWith('__chrome')) {
      obj.material = mats.alloy;
    } else if (name.endsWith('__rubber') || name.endsWith('__tyre')) {
      obj.material = mats.rubber;
    } else if (name.endsWith('__carbon') || name.endsWith('__trim')) {
      obj.material = mats.carbon;
    } else if (name.endsWith('__interior') || name.endsWith('__dark')) {
      obj.material = mats.interior;
    } else if (name.endsWith('__lamp_front') || name.endsWith('__headlamp')) {
      obj.material = mats.headlamp;
    } else if (name.endsWith('__lamp_rear') || name.endsWith('__taillamp')) {
      obj.material = mats.taillamp;
    } else if (name.endsWith('__caliper')) {
      obj.material = mats.caliper;
    } else if (name.endsWith('__accent')) {
      obj.material = mats.accentBlue;
    }
    obj.castShadow = true;
    obj.receiveShadow = true;
  });
}
