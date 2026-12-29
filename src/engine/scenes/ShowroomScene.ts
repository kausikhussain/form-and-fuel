import * as THREE from 'three';
import { CAR_BY_ID, CARS, getCarPaint, HERO_ORDER } from '@/data/cars';
import { createCarRig, type CarRig } from '@/engine/carLoader';
import type { EngineContext, ScenePaneHandle } from '@/engine/engineCore';
import { prefetchCarGlb, trimStaleHeavyCache } from '@/engine/gltfDropIn';
import {
  setMaterialHeadlights,
  setMaterialTargetPaint,
  stepCarMaterials,
} from '@/engine/materialSystem';
import { getState, setState } from '@/state/store';
import type { CameraViewId, CarId, WallMode } from '@/types/bayline';

/**
 * Generates crisp illuminated architectural signage textures (BAYLINE, bay model walls).
 */
function createBayWallTexture(text: string, bgHex: string, mode: WallMode): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  if (mode === 'white') {
    ctx.fillStyle = '#eceef2';
    ctx.fillRect(0, 0, w, h);
  } else if (mode === 'stripes') {
    ctx.fillStyle = '#0e1116';
    ctx.fillRect(0, 0, w, h);
    const cols = ['#1c69d4', '#d92626', '#6fa8ff'];
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = cols[i % 3];
      ctx.fillRect(i * (w / 6), 0, w / 10, h);
    }
    ctx.fillStyle = bgHex;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  } else {
    // Rich backlit architectural glow panel matching 02-hall.jpg & 03-bay.jpg
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, w * 0.65);
    grad.addColorStop(0, bgHex);
    grad.addColorStop(1, shadeHex(bgHex, -28));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtle architectural panel grid seams
  ctx.strokeStyle = mode === 'white' ? 'rgba(0,0,0,0.09)' : 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 3;
  for (let gx = 1; gx < 4; gx++) {
    ctx.beginPath();
    ctx.moveTo((w / 4) * gx, 0);
    ctx.lineTo((w / 4) * gx, h);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, h * 0.5);
  ctx.lineTo(w, h * 0.5);
  ctx.stroke();

  // Giant bold model typography
  const isDarkText = mode === 'white';
  ctx.fillStyle = isDarkText ? '#0b0e14' : '#ffffff';
  const fontSize = text.length > 6 ? 185 : text.length > 4 ? 225 : 290;
  ctx.font = `800 ${fontSize}px "Archivo", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w * 0.5, h * 0.53);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createFacadeSignTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#f6f8fb';
  ctx.shadowColor = 'rgba(220,235,255,0.65)';
  ctx.shadowBlur = 18;
  ctx.font = '800 176px "Archivo", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BAYLINE', w * 0.5, h * 0.53);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWetFloorTexture(): THREE.CanvasTexture {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#181c23';
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = 'rgba(8, 10, 14, 0.8)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    const p = (i * s) / 4;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(s, p);
    ctx.stroke();
  }
  // Subtle damp asphalt speckles
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * s;
    const y = Math.random() * s;
    const alpha = Math.random() * 0.08;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fillRect(x, y, 2 + Math.random() * 5, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRibbedMetalTexture(repeatX = 12, repeatY = 1): THREE.CanvasTexture {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#14171d';
  ctx.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x += 16) {
    ctx.fillStyle = '#1f232c';
    ctx.fillRect(x, 0, 6, s);
    ctx.fillStyle = '#0c0e12';
    ctx.fillRect(x + 6, 0, 3, s);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function shadeHex(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

interface BayHandle {
  carId: CarId;
  side: 1 | -1; // 1 = right (+X), -1 = left (-X)
  z: number;
  wallMesh: THREE.Mesh;
  wallMat: THREE.MeshBasicMaterial;
  mirrorWallMesh: THREE.Mesh;
  mirrorWallMat: THREE.MeshBasicMaterial;
  lightHex: string;
  openAmount: number;
  isOpen: boolean;
  lastTextureKey: string;
}

export class ShowroomScene implements ScenePaneHandle {
  public id = 'showroom';
  public priority = 0;
  public element: HTMLElement | null = null;
  public trackElement: HTMLElement | null = null;
  public isBuilt = false;
  public isVisible = true;
  public progress = 0;

  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.2, 220);
  private rigs = new Map<CarId, CarRig>();
  private mirrorRigs = new Map<CarId, THREE.Group>();
  private doorBlades: THREE.Mesh[] = [];
  private mirrorDoorBlades: THREE.Mesh[] = [];
  private bays: BayHandle[] = [];
  private hallBayLights: THREE.PointLight[] = [];
  private facadeSign!: THREE.Mesh;
  private mirrorSign!: THREE.Mesh;
  private hallLightGroup = new THREE.Group();

  // Exterior drag look-around
  private heroYaw = 0;
  private heroPitch = 0;
  private heroYawTarget = 0;

  // Opening timeline state (0..1 over ~7.2s)
  private openingStarted = false;
  private openingElapsed = 0;
  private readonly openingDuration = 7.2;
  private clickOriginX = 0;

  // Inspector orbit state
  private orbitYaw = -0.68;
  private orbitPitch = 0.24;
  private orbitDist = 5.4;
  private targetOrbitYaw = -0.68;
  private targetOrbitPitch = 0.24;
  private targetOrbitDist = 5.4;
  private idleTimer = 0;
  private isDragging = false;

  // Camera smoothing + zero-alloc scratch vectors
  private camPos = new THREE.Vector3(0, 2.2, 28.5);
  private camLook = new THREE.Vector3(0, 2.8, 0);
  private tmpVecA = new THREE.Vector3();
  private tmpVecB = new THREE.Vector3();
  private tmpVecC = new THREE.Vector3();
  private tmpStopPosA = new THREE.Vector3();
  private tmpStopLookA = new THREE.Vector3();
  private tmpStopPosB = new THREE.Vector3();
  private tmpStopLookB = new THREE.Vector3();
  private shadowsDirty = true;
  private hallUpgradeInFlight = false;
  private lastInspectorUpgradeId: CarId | null = null;
  private lastPrefetchedFullId: CarId | null = null;
  private inspectorUpgradeTimer: ReturnType<typeof setTimeout> | null = null;
  private mirrorBuiltSet = new Set<CarId>();
  private lastSyncedBay = -1;
  private lastWallMode: WallMode = 'match';
  private lastPaintsHash = '';
  private lastHeadlights = true;

  public build(ctx: EngineContext): void {
    this.scene.background = new THREE.Color('#040812');
    this.scene.fog = new THREE.FogExp2('#050914', 0.011);
    this.scene.environment = ctx.envMap;

    // 1. Lights
    const hemi = new THREE.HemisphereLight('#8fb3e8', '#151922', 0.52);
    this.scene.add(hemi);

    const keyDir = new THREE.DirectionalLight('#d7e6ff', 1.35);
    keyDir.position.set(14, 22, 26);
    keyDir.castShadow = !ctx.isTouch;
    keyDir.shadow.mapSize.set(1024, 1024);
    keyDir.shadow.camera.near = 2;
    keyDir.shadow.camera.far = 90;
    keyDir.shadow.camera.left = -26;
    keyDir.shadow.camera.right = 26;
    keyDir.shadow.camera.top = 18;
    keyDir.shadow.camera.bottom = -12;
    this.scene.add(keyDir);

    const warmInterior = new THREE.PointLight('#ffe8c4', 28, 38, 1.5);
    warmInterior.position.set(0, 6.2, -14);
    this.scene.add(warmInterior);

    // 2. Wet Reflective Forecourt + Polished Hall Floor (single continuous plane)
    const floorTex = createWetFloorTexture();
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#1b2029',
      map: floorTex,
      roughness: 0.22,
      metalness: 0.45,
      transparent: true,
      opacity: 0.68,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 148), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -28);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Deep sub-floor dark backdrop so inverted mirrors fade richly into midnight
    const subFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 160),
      new THREE.MeshBasicMaterial({ color: '#03060c' })
    );
    subFloor.rotation.x = -Math.PI / 2;
    subFloor.position.set(0, -10.5, -28);
    this.scene.add(subFloor);

    // 3. Exterior Steel Shed Architecture (01-hero.jpg)
    this.buildExteriorBuilding();

    // 4. Deep Exhibition Corridor Hall (02-hall.jpg)
    this.buildHallCorridor();

    // 5. Seven Real 3D GLB Vehicle Rigs — Stage 1 boots instantly using ultra-light `far` GLBs
    //    (center SF90 & 911 prioritized P0), then seamlessly upgrades to `light` & `full` on demand!
    const s = getState();
    let loaded = 0;
    const heroBootOrder: CarId[] = ['sf90', '911', 'revuelto', 'i8', 'm2', 'gt2', 'chiron'];
    setState({ loadedCarsCount: 0, loadProgress: 0.12 });
    for (let idx = 0; idx < heroBootOrder.length; idx++) {
      const car = CAR_BY_ID[heroBootOrder[idx]];
      const rig = createCarRig(
        car.id,
        s.paintsByCar[car.id],
        'front',
        0.88,
        'far',
        () => {
          loaded += 1;
          // Rebuild mirror proxy only from fast `far` silhouette mesh (never clone 300k-tri `full` GLBs into sub-floor!)
        if (!this.mirrorBuiltSet.has(car.id)) {
          this.mirrorBuiltSet.add(car.id);
          this.rebuildMirrorProxy(car.id);
        }
          this.shadowsDirty = true;
          setState({ loadedCarsCount: loaded, loadProgress: loaded / CARS.length });
        },
        0
      );
      this.rigs.set(car.id, rig);
      this.scene.add(rig.root);

      const mirror = this.createMirrorProxy(rig.root);
      this.mirrorRigs.set(car.id, mirror);
      this.scene.add(mirror);
    }

    // Place cars initially on forecourt matching HERO_ORDER
    this.positionCarsOnForecourt(0);

    // Prewarm shared `realPaint` program immediately during Showroom build (invisible sub-floor seed)
    // so arriving car GLBs suffer zero clearcoat shader compilation hitches.
    const sf90Rig = this.rigs.get('sf90');
    if (sf90Rig) {
      const warmGeo = new THREE.BoxGeometry(0.001, 0.001, 0.001);
      const warmPaintMesh = new THREE.Mesh(warmGeo, sf90Rig.materials.realPaint);
      warmPaintMesh.position.set(0, -6, 0);
      warmPaintMesh.frustumCulled = false;
      this.scene.add(warmPaintMesh);
    }

    if (s.reducedMotion) {
      this.openingElapsed = this.openingDuration;
      this.openingStarted = true;
      setState({ showroomOpened: true, openingProgress: 1 });
      this.positionCarsInBays();
      this.camPos.set(0, 2.2, -3.5);
      this.camLook.set(0, 1.8, -32);
    }
  }

  private rebuildMirrorProxy(carId: CarId): void {
    const rig = this.rigs.get(carId);
    if (!rig) return;
    const prev = this.mirrorRigs.get(carId);
    if (prev) this.scene.remove(prev);
    const mirror = this.createMirrorProxy(rig.root);
    mirror.position.set(rig.root.position.x, -0.02, rig.root.position.z);
    mirror.rotation.copy(rig.root.rotation);
    this.mirrorRigs.set(carId, mirror);
    this.scene.add(mirror);
  }

  private createMirrorProxy(src: THREE.Group): THREE.Group {
    const clone = src.clone(true);
    clone.scale.set(1, -1, 1);
    clone.position.y = -0.02;
    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
        // Skip the floor contact shadow on mirror
        if (obj.geometry instanceof THREE.PlaneGeometry) {
          obj.visible = false;
        }
      }
    });
    return clone;
  }

  private buildExteriorBuilding(): void {
    const ribMat = new THREE.MeshStandardMaterial({
      color: '#1b1f26',
      map: createRibbedMetalTexture(8, 2),
      roughness: 0.56,
      metalness: 0.65,
    });
    const wingWallMat = new THREE.MeshStandardMaterial({
      color: '#141820',
      map: createRibbedMetalTexture(16, 1),
      roughness: 0.52,
      metalness: 0.55,
    });
    const glowWhite = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.5, 2.7) });
    const wingGlassMat = new THREE.MeshPhysicalMaterial({
      color: '#252930',
      roughness: 0.14,
      metalness: 0.4,
      transparent: true,
      opacity: 0.66,
    });
    const warmBackdropMat = new THREE.MeshBasicMaterial({ color: '#474036' });

    // Central gable frame (width 18m, eave 5.6m, peak 11.4m)
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-9.0, 5.6);
    gableShape.lineTo(-9.0, 6.2);
    gableShape.lineTo(0, 11.4);
    gableShape.lineTo(9.0, 6.2);
    gableShape.lineTo(9.0, 5.6);
    gableShape.lineTo(0, 10.6);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 1.1, bevelEnabled: false });
    const gableMesh = new THREE.Mesh(gableGeo, ribMat);
    gableMesh.position.set(0, 0, -0.5);
    this.scene.add(gableMesh);

    // Subtle dark triangle fascia above the doors
    const fasciaShape = new THREE.Shape();
    fasciaShape.moveTo(-8.8, 5.5);
    fasciaShape.lineTo(0, 10.5);
    fasciaShape.lineTo(8.8, 5.5);
    fasciaShape.closePath();
    const fascia = new THREE.Mesh(new THREE.ShapeGeometry(fasciaShape), ribMat);
    fascia.position.set(0, 0, 0.05);
    this.scene.add(fascia);

    // Glowing architectural gable outline tubes
    const addTube = (ax: number, ay: number, bx: number, by: number, z: number, thickness = 0.16) => {
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(len, thickness, thickness), glowWhite);
      bar.position.set((ax + bx) * 0.5, (ay + by) * 0.5, z);
      bar.rotation.z = Math.atan2(dy, dx);
      this.scene.add(bar);

      // Mirrored reflection glow tube
      const mBar = bar.clone();
      mBar.position.y = -bar.position.y - 0.02;
      mBar.rotation.z = -bar.rotation.z;
      this.scene.add(mBar);
    };

    // Main outer gable peak glow
    addTube(-9.4, 5.5, 0, 11.4, 0.65, 0.22);
    addTube(0, 11.4, 9.4, 5.5, 0.65, 0.22);
    // Inner gable highlight chevron
    addTube(-8.2, 5.6, 0, 10.4, 0.62, 0.14);
    addTube(0, 10.4, 8.2, 5.6, 0.62, 0.14);
    // Vertical door jamb posts
    addTube(-9.4, 0, -9.4, 5.5, 0.65, 0.22);
    addTube(9.4, 0, 9.4, 5.5, 0.65, 0.22);
    // Wing eaves horizontal light strips
    addTube(-32, 5.4, -9.4, 5.4, 0.4, 0.16);
    addTube(9.4, 5.4, 32, 5.4, 0.4, 0.16);

    // Left & right glass exhibition wings
    for (const side of [-1, 1]) {
      const wingX = side * 20.8;
      // Warm interior fake room depth backdrop
      const warm = new THREE.Mesh(new THREE.PlaneGeometry(22.4, 5.2), warmBackdropMat);
      warm.position.set(wingX, 2.6, -2.5);
      this.scene.add(warm);

      // Mirror glow backdrop
      const mWarm = new THREE.Mesh(
        new THREE.PlaneGeometry(22.4, 5.2),
        new THREE.MeshBasicMaterial({ color: '#26221d', transparent: true, opacity: 0.45 })
      );
      mWarm.position.set(wingX, -2.6, -2.5);
      this.scene.add(mWarm);

      // Outer glazing sheet
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(22.4, 5.2), wingGlassMat);
      glass.position.set(wingX, 2.6, 0.25);
      this.scene.add(glass);

      // Roof overhang fascia
      const overhang = new THREE.Mesh(new THREE.BoxGeometry(22.8, 0.55, 3.4), wingWallMat);
      overhang.position.set(wingX, 5.45, -1.2);
      this.scene.add(overhang);

      // Vertical steel mullions
      for (let i = 0; i < 6; i++) {
        const mx = side * (11.5 + i * 3.6);
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 5.2, 0.22), ribMat);
        mullion.position.set(mx, 2.6, 0.28);
        this.scene.add(mullion);
      }
      // Subtle interior warm ceiling light bar
      const strip = new THREE.Mesh(new THREE.BoxGeometry(20, 0.12, 0.25), glowWhite);
      strip.position.set(wingX, 4.95, -0.4);
      this.scene.add(strip);
    }

    // 22 Rotating Steel Entrance Blades (curtain doors that open in a wave!)
    const bladeCount = 22;
    const totalW = 17.6;
    const bladeW = totalW / bladeCount;
    const bladeGeo = new THREE.BoxGeometry(bladeW - 0.04, 5.5, 0.18);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: '#181c23',
      roughness: 0.48,
      metalness: 0.72,
    });
    for (let i = 0; i < bladeCount; i++) {
      const x = -totalW * 0.5 + (i + 0.5) * bladeW;
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.position.set(x, 2.75, 0.15);
      blade.userData.baseX = x;
      this.scene.add(blade);
      this.doorBlades.push(blade);

      const mBlade = blade.clone();
      mBlade.position.y = -2.75;
      mBlade.userData.baseX = x;
      this.scene.add(mBlade);
      this.mirrorDoorBlades.push(mBlade);
    }

    // Giant white illuminated BAYLINE sign across front facade
    const signTex = createFacadeSignTexture();
    const signMat = new THREE.MeshBasicMaterial({
      map: signTex,
      transparent: true,
      depthWrite: false,
    });
    this.facadeSign = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 3.2), signMat);
    this.facadeSign.position.set(0, 4.45, 0.78);
    this.scene.add(this.facadeSign);

    this.mirrorSign = new THREE.Mesh(
      new THREE.PlaneGeometry(13.2, 3.2),
      new THREE.MeshBasicMaterial({ map: signTex, transparent: true, opacity: 0.65, depthWrite: false })
    );
    this.mirrorSign.scale.y = -1;
    this.mirrorSign.position.set(0, -4.45, 0.78);
    this.scene.add(this.mirrorSign);
  }

  private buildHallCorridor(): void {
    const hallLen = 88;
    const hallHalfW = 9.0;
    const wallMat = new THREE.MeshStandardMaterial({
      color: '#101319',
      map: createRibbedMetalTexture(24, 1),
      roughness: 0.62,
      metalness: 0.45,
      side: THREE.DoubleSide,
    });
    const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.25, 2.35) });
    const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 2.45, 2.35) });
    const frameMat = new THREE.MeshStandardMaterial({ color: '#14171d', roughness: 0.4, metalness: 0.7 });

    // Side dark ribbed outer walls & ceiling shell
    for (const side of [-1, 1]) {
      const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(hallLen, 6.2), wallMat);
      sideWall.position.set(side * hallHalfW, 3.1, -hallLen * 0.5);
      sideWall.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      this.hallLightGroup.add(sideWall);
    }

    // Sloped pitched roof panels matching steel shed gable
    const roofW = Math.hypot(hallHalfW, 4.8);
    const roofAng = Math.atan2(4.8, hallHalfW);
    for (const side of [-1, 1]) {
      const roof = new THREE.Mesh(new THREE.PlaneGeometry(roofW, hallLen), wallMat);
      roof.position.set(side * (hallHalfW * 0.5), 5.6 + 2.4, -hallLen * 0.5);
      roof.rotation.x = Math.PI / 2;
      roof.rotation.y = side * roofAng;
      this.hallLightGroup.add(roof);
    }

    // Far dark end wall
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(18.5, 11.4),
      new THREE.MeshBasicMaterial({ color: '#05070a' })
    );
    backWall.position.set(0, 5.7, -hallLen);
    this.hallLightGroup.add(backWall);

    // Repeated V-shaped ceiling light beams every 6.5m via InstancedMesh (cuts 84 draw calls -> 3!)
    const rowZ: number[] = [];
    for (let z = -3; z > -hallLen; z -= 6.5) rowZ.push(z);
    const beamCount = rowZ.length * 2;
    const dummy = new THREE.Object3D();

    const beamInst = new THREE.InstancedMesh(new THREE.BoxGeometry(roofW * 0.96, 0.14, 0.18), stripMat, beamCount);
    beamInst.position.y = 5.5 + 2.38;
    const postInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 5.5, 0.12), stripMat, beamCount);
    postInst.position.y = 2.75;
    const mBeamMat = new THREE.MeshBasicMaterial({ color: '#8e96a3', transparent: true, opacity: 0.28 });
    const mBeamInst = new THREE.InstancedMesh(new THREE.BoxGeometry(roofW * 0.92, 0.12, 0.18), mBeamMat, beamCount);
    mBeamInst.position.y = -(5.5 + 2.38);

    let bIdx = 0;
    for (const z of rowZ) {
      for (const side of [-1, 1]) {
        dummy.position.set(side * (hallHalfW * 0.5), 0, z);
        dummy.rotation.set(0, 0, side > 0 ? -roofAng : roofAng);
        dummy.updateMatrix();
        beamInst.setMatrixAt(bIdx, dummy.matrix);

        dummy.position.set(side * (hallHalfW - 0.12), 0, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        postInst.setMatrixAt(bIdx, dummy.matrix);

        dummy.position.set(side * (hallHalfW * 0.5), 0, z);
        dummy.rotation.set(0, 0, side > 0 ? roofAng : -roofAng);
        dummy.updateMatrix();
        mBeamInst.setMatrixAt(bIdx, dummy.matrix);
        bIdx += 1;
      }
    }
    beamInst.instanceMatrix.needsUpdate = true;
    postInst.instanceMatrix.needsUpdate = true;
    mBeamInst.instanceMatrix.needsUpdate = true;
    this.hallLightGroup.add(beamInst, postInst, mBeamInst);

    // Floating hanging rectangular softbox lamps along the hall centerline (InstancedMesh)
    const lampZs = [-11, -24, -37, -50, -63];
    const panelInst = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, 0.12, 2.3), lampMat, lampZs.length);
    panelInst.position.y = 4.95;
    const rimInst = new THREE.InstancedMesh(new THREE.BoxGeometry(3.56, 0.18, 2.46), frameMat, lampZs.length);
    rimInst.position.y = 5.01;
    const rodInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.025, 0.025, 3.8, 6), frameMat, lampZs.length);
    rodInst.position.y = 6.85;
    const mPanelInst = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(3.4, 2.3),
      new THREE.MeshBasicMaterial({ color: '#c8d0db', transparent: true, opacity: 0.25 }),
      lampZs.length
    );
    mPanelInst.position.y = -4.95;

    lampZs.forEach((lz, li) => {
      const ox = lz % 2 === 0 ? -2.2 : 2.2;
      dummy.position.set(ox, 0, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      panelInst.setMatrixAt(li, dummy.matrix);
      rimInst.setMatrixAt(li, dummy.matrix);
      rodInst.setMatrixAt(li, dummy.matrix);

      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      mPanelInst.setMatrixAt(li, dummy.matrix);
    });
    panelInst.instanceMatrix.needsUpdate = true;
    rimInst.instanceMatrix.needsUpdate = true;
    rodInst.instanceMatrix.needsUpdate = true;
    mPanelInst.instanceMatrix.needsUpdate = true;
    this.hallLightGroup.add(panelInst, rimInst, rodInst, mPanelInst);

    // Seven Display Bay Backlit Walls (alternating Right / Left matching 02-hall.jpg!)
    CARS.forEach((car, i) => {
      const side: 1 | -1 = i % 2 === 0 ? 1 : -1; // SF90 right, 911 left, Revuelto right, i8 left...
      const z = -12 - i * 10;
      const paint = getCarPaint(car, getState().paintsByCar[car.id]);
      const tex = createBayWallTexture(car.shortName, paint.lightHex, 'match');
      const wallMat = new THREE.MeshBasicMaterial({ map: tex });
      const wallMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 4.9), wallMat);
      wallMesh.position.set(side * (hallHalfW - 0.18), 2.55, z);
      wallMesh.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      this.hallLightGroup.add(wallMesh);

      // Inverted reflection of the glowing bay wall right under the polished floor
      const mirrorWallMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.58 });
      const mirrorWallMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 4.9), mirrorWallMat);
      mirrorWallMesh.scale.y = -1;
      mirrorWallMesh.position.set(side * (hallHalfW - 0.18), -2.55, z);
      mirrorWallMesh.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      this.hallLightGroup.add(mirrorWallMesh);

      this.bays.push({
        carId: car.id,
        side,
        z,
        wallMesh,
        wallMat,
        mirrorWallMesh,
        mirrorWallMat,
        lightHex: paint.lightHex,
        openAmount: 0,
        isOpen: false,
        lastTextureKey: `${car.id}:${paint.lightHex}:match`,
      });
    });

    // Pool just 2 active hall bay PointLights so NUM_POINT_LIGHTS stays constant (0 shader recompiles!)
    for (let li = 0; li < 2; li++) {
      const bayLight = new THREE.PointLight('#ffffff', 0, 18, 1.8);
      bayLight.position.set(0, 3.1, -12 - li * 10);
      this.hallLightGroup.add(bayLight);
      this.hallBayLights.push(bayLight);
    }

    this.scene.add(this.hallLightGroup);
  }

  private getForecourtSpot(carId: CarId): { x: number; z: number; rotY: number } {
    const idx = HERO_ORDER.indexOf(carId);
    // Low symmetrical lineup leaving BAYLINE gable sign & Open CTA completely unobstructed (01-hero.jpg)
    const xs = [-11.4, -7.6, -3.9, 0.0, 3.9, 7.6, 11.4];
    const zs = [10.6, 10.9, 11.2, 11.4, 11.2, 10.9, 10.6];
    const rots = [0.18, 0.12, 0.06, 0.0, -0.06, -0.12, -0.18];
    return { x: xs[idx] ?? 0, z: zs[idx] ?? 11.0, rotY: rots[idx] ?? 0 };
  }

  private positionCarsOnForecourt(pullPhase: number): void {
    for (const car of CARS) {
      const rig = this.rigs.get(car.id);
      const mir = this.mirrorRigs.get(car.id);
      if (!rig || !mir) continue;
      const spot = this.getForecourtSpot(car.id);
      const pull = pullPhase * 22;
      const x = spot.x + Math.sin(spot.rotY) * pull;
      const z = spot.z + Math.cos(spot.rotY) * pull;
      rig.root.position.set(x, 0, z);
      rig.root.rotation.set(0, spot.rotY, 0);
      rig.setWheelsRoll(pull * 1.4, 0);
      rig.setBodyPitchRoll(-pullPhase * 0.025, 0);
      mir.position.set(x, -0.02, z);
      mir.rotation.set(0, spot.rotY, 0);
    }
  }

  private getBayPose(carIndex: number): { x: number; z: number; rotY: number } {
    const bay = this.bays[carIndex];
    const x = bay.side * 4.1;
    const rotY = bay.side > 0 ? -0.44 : 0.44;
    return { x, z: bay.z + 1.2, rotY };
  }

  private positionCarsInBays(driveInT = 1): void {
    const eased = 1 - Math.pow(1 - Math.min(1, Math.max(0, driveInT)), 3);
    CARS.forEach((car, i) => {
      const rig = this.rigs.get(car.id);
      const mir = this.mirrorRigs.get(car.id);
      if (!rig || !mir) return;
      const pose = this.getBayPose(i);
      const zStart = pose.z + 18 * (1 - eased);
      const yawDrift = Math.sin((1 - eased) * Math.PI) * (this.bays[i].side * 0.35);
      rig.root.position.set(pose.x, 0, zStart);
      rig.root.rotation.set(0, pose.rotY + yawDrift, 0);
      rig.setWheelsRoll(eased * 18, -yawDrift * 0.5);
      rig.setBodyPitchRoll(0, yawDrift * 0.08);
      mir.position.set(pose.x, -0.02, zStart);
      mir.rotation.set(0, pose.rotY + yawDrift, 0);
    });
  }

  public triggerOpen(clickNormX = 0): void {
    if (this.openingStarted) return;
    this.openingStarted = true;
    this.clickOriginX = clickNormX * 8;
    setState({ showroomOpened: false, openingProgress: 0 });
  }

  public skipOpen(): void {
    this.openingStarted = true;
    this.openingElapsed = this.openingDuration;
    setState({ showroomOpened: true, openingProgress: 1 });
    this.positionCarsInBays(1);
    this.updateBlades(1);
  }

  public adjustHeroDrag(dx: number, dy: number): void {
    this.heroYawTarget = Math.max(-0.34, Math.min(0.34, this.heroYawTarget - dx * 0.0014));
    this.heroPitch = Math.max(-0.08, Math.min(0.14, this.heroPitch + dy * 0.0008));
  }

  public setInspectorDragging(on: boolean): void {
    this.isDragging = on;
    if (on) this.idleTimer = 0;
  }

  public adjustOrbit(dx: number, dy: number): void {
    this.targetOrbitYaw -= dx * 0.0075;
    this.targetOrbitPitch = Math.max(0.08, Math.min(1.48, this.targetOrbitPitch + dy * 0.0055));
    this.idleTimer = 0;
  }

  public adjustZoom(deltaY: number): void {
    this.targetOrbitDist = Math.max(3.6, Math.min(9.5, this.targetOrbitDist + deltaY * 0.004));
    this.idleTimer = 0;
  }

  public setCameraPreset(view: CameraViewId): void {
    this.idleTimer = 0;
    const isTop = view === 'top';
    if (view === 'three-quarter') {
      this.targetOrbitYaw = -0.68;
      this.targetOrbitPitch = 0.24;
      this.targetOrbitDist = 5.4;
    } else if (view === 'front') {
      this.targetOrbitYaw = 0.0;
      this.targetOrbitPitch = 0.16;
      this.targetOrbitDist = 5.2;
    } else if (view === 'side') {
      this.targetOrbitYaw = Math.PI * 0.5;
      this.targetOrbitPitch = 0.14;
      this.targetOrbitDist = 5.8;
    } else if (view === 'rear') {
      this.targetOrbitYaw = Math.PI;
      this.targetOrbitPitch = 0.22;
      this.targetOrbitDist = 5.2;
    } else if (isTop) {
      this.targetOrbitYaw = 0;
      this.targetOrbitPitch = 1.48;
      this.targetOrbitDist = 6.4;
    }
  }

  private updateBlades(openProgress: number): void {
    for (let i = 0; i < this.doorBlades.length; i++) {
      const blade = this.doorBlades[i];
      const mBlade = this.mirrorDoorBlades[i];
      const bx = blade.userData.baseX as number;
      const dist = Math.abs(bx - this.clickOriginX);
      const delay = dist * 0.032;
      const localT = Math.max(0, Math.min(1, (openProgress - delay * 0.25) * 1.45));
      const rot = localT * (Math.PI * 0.48);
      const slideSide = bx < 0 ? -1 : 1;
      const slide = Math.max(0, (localT - 0.35) / 0.65) * 7.8;

      blade.rotation.y = rot;
      blade.position.x = bx + slideSide * slide;
      blade.visible = localT < 0.99;

      mBlade.rotation.y = rot;
      mBlade.position.x = blade.position.x;
      mBlade.visible = blade.visible;
    }
    const signAlpha = Math.max(0, 1 - openProgress * 2.2);
    (this.facadeSign.material as THREE.MeshBasicMaterial).opacity = signAlpha;
    this.facadeSign.visible = signAlpha > 0.02;
    (this.mirrorSign.material as THREE.MeshBasicMaterial).opacity = signAlpha * 0.65;
    this.mirrorSign.visible = signAlpha > 0.02;
  }

  private syncMaterialsAndWalls(): void {
    const s = getState();
    const paintsKey = JSON.stringify(s.paintsByCar);
    const shouldRefresh =
      paintsKey !== this.lastPaintsHash ||
      s.wallMode !== this.lastWallMode ||
      s.headlightsOn !== this.lastHeadlights;

    if (shouldRefresh) {
      this.lastPaintsHash = paintsKey;
      this.lastWallMode = s.wallMode;
      this.lastHeadlights = s.headlightsOn;

      for (const bay of this.bays) {
        const car = CAR_BY_ID[bay.carId];
        const paint = getCarPaint(car, s.paintsByCar[bay.carId]);
        const rig = this.rigs.get(bay.carId);
        if (rig) {
          rig.accentMat.color.set(paint.lightHex);
          setMaterialTargetPaint(
            rig.materials,
            paint,
            s.wallMode === 'white' ? '#eef2f6' : paint.lightHex
          );
          setMaterialHeadlights(rig.materials, s.headlightsOn);
        }
        const texKey = `${car.id}:${paint.lightHex}:${s.wallMode}`;
        if (bay.lastTextureKey !== texKey) {
          bay.lastTextureKey = texKey;
          const oldTex = bay.wallMat.map;
          const newTex = createBayWallTexture(car.shortName, paint.lightHex, s.wallMode);
          bay.wallMat.map = newTex;
          bay.wallMat.needsUpdate = true;
          bay.mirrorWallMat.map = newTex;
          bay.mirrorWallMat.needsUpdate = true;
          bay.lightHex = s.wallMode === 'white' ? '#eef2f6' : paint.lightHex;
          oldTex?.dispose();
        }
      }
    }
  }

  public update(_dt: number, progress: number, _rect: DOMRect, ctx: EngineContext): void {
    const dt = Math.min(0.05, Math.max(0.001, _dt));
    const s = getState();
    this.syncMaterialsAndWalls();
    for (const rig of this.rigs.values()) {
      stepCarMaterials(rig.materials, dt);
    }

    if (this.shadowsDirty) {
      ctx.renderer.shadowMap.needsUpdate = true;
      this.shadowsDirty = false;
    }

    // Phase 1: Exterior hero (before opening finishes)
    if (!s.showroomOpened) {
      for (let i = 0; i < this.hallBayLights.length; i++) {
        if (!this.openingStarted) {
          this.hallBayLights[i].intensity = 0;
        } else if (this.bays[i]) {
          const b = this.bays[i];
          this.hallBayLights[i].position.set(b.side * (9.0 - 2.4), 3.1, b.z);
          this.hallBayLights[i].color.set(b.lightHex);
          this.hallBayLights[i].intensity = 10;
        }
      }
      this.heroYaw += (this.heroYawTarget - this.heroYaw) * Math.min(1, dt * 6);
      if (!this.openingStarted) {
        this.updateBlades(0);
        this.positionCarsOnForecourt(0);
        const targetX = Math.sin(this.heroYaw) * 9.5;
        const targetY = 2.15 + this.heroPitch * 4;
        const targetZ = 31.8 - Math.abs(this.heroYaw) * 2.5;
        this.camPos.lerp(this.tmpVecA.set(targetX, targetY, targetZ), Math.min(1, dt * 5));
        this.camLook.lerp(this.tmpVecB.set(0, 3.0, -2), Math.min(1, dt * 5));
        this.camera.position.copy(this.camPos);
        this.camera.lookAt(this.camLook);
        return;
      }

      // Deterministic 7.2s opening timeline
      ctx.renderer.shadowMap.needsUpdate = true;
      this.openingElapsed = Math.min(this.openingDuration, this.openingElapsed + dt);
      const t = this.openingElapsed;
      const p = t / this.openingDuration;
      setState({ openingProgress: p });

      // 0..2.2s cars pull out past camera
      const pullT = Math.min(1, t / 2.2);
      if (t < 2.6) {
        this.positionCarsOnForecourt(pullT * pullT * 1.35);
      } else {
        // 3.6..7.2s cars race back into bays inside
        const driveInT = Math.max(0, Math.min(1, (t - 3.6) / 3.2));
        this.positionCarsInBays(driveInT);
      }

      // 1.0..3.6s front steel blades rotate and slide aside
      const bladeT = Math.max(0, Math.min(1, (t - 0.9) / 2.5));
      this.updateBlades(bladeT);

      // 2.2..6.5s camera walks straight through the unfolding gable doorway
      const walkT = Math.max(0, Math.min(1, (t - 2.1) / 4.2));
      const wEase = walkT * walkT * (3 - 2 * walkT);
      this.camera.position.set(0, 2.2 + Math.sin(wEase * Math.PI) * 0.35, 28.0 + (-3.2 - 28.0) * wEase);
      this.camera.lookAt(0, 2.7 - wEase * 0.65, -26 * wEase);

      if (t >= this.openingDuration) {
        this.shadowsDirty = true;
        setState({ showroomOpened: true, openingProgress: 1, activeBayIndex: 0 });
      }
      return;
    }

    // Smooth bay wall fold & illumination + distance PointLight culling
    const camZ = this.camera.position.z;
    for (const bay of this.bays) {
      const inspectedHere = s.inspectorCarId === bay.carId;
      const dist = Math.abs(camZ - bay.z);
      if (inspectedHere) {
        bay.isOpen = true;
      } else if (!bay.isOpen && dist < 14.5) {
        bay.isOpen = true;
      } else if (bay.isOpen && dist > 19.5) {
        bay.isOpen = false;
      }
      const targetOpen = bay.isOpen ? 1 : 0;
      bay.openAmount += (targetOpen - bay.openAmount) * Math.min(1, dt * 6.5);
      const baseRotY = bay.side > 0 ? -Math.PI / 2 : Math.PI / 2;
      const foldOffset = bay.side * (1 - bay.openAmount) * 0.16;
      bay.wallMesh.rotation.y = baseRotY + foldOffset;
      bay.mirrorWallMesh.rotation.y = baseRotY + foldOffset;
    }

    // Position the 2 pooled hall PointLights onto the 2 nearest bays (or inspected bay first)
    let firstIdx = s.inspectorCarId ? CARS.findIndex((c) => c.id === s.inspectorCarId) : -1;
    let bestD = Infinity;
    if (firstIdx < 0) {
      for (let i = 0; i < this.bays.length; i++) {
        const d = Math.abs(camZ - this.bays[i].z);
        if (d < bestD) {
          bestD = d;
          firstIdx = i;
        }
      }
    }
    let secondIdx = -1;
    let bestD2 = Infinity;
    for (let i = 0; i < this.bays.length; i++) {
      if (i === firstIdx) continue;
      const d = Math.abs(camZ - this.bays[i].z);
      if (d < bestD2) {
        bestD2 = d;
        secondIdx = i;
      }
    }
    const pair = [firstIdx, secondIdx];
    for (let li = 0; li < this.hallBayLights.length; li++) {
      const bi = pair[li];
      const pt = this.hallBayLights[li];
      const b = bi >= 0 ? this.bays[bi] : undefined;
      if (b) {
        pt.position.set(b.side * (9.0 - 2.4), 3.1, b.z);
        pt.color.set(b.lightHex);
        pt.intensity = 4.5 + b.openAmount * 11.5;
      } else {
        pt.intensity = 0;
      }
    }

    // Phase 2: Individual Car Inspector (04-studio.jpg, 05-top-view.jpg, 06-next-car.jpg)
    if (s.inspectorCarId) {
      const carIdx = CARS.findIndex((c) => c.id === s.inspectorCarId);
      const bay = this.bays[carIdx];
      const rig = this.rigs.get(s.inspectorCarId);
      const mir = this.mirrorRigs.get(s.inspectorCarId);
      if (!bay || !rig || !mir) return;

      // P1: Debounce high-detail `full` GLB stream (240ms settle) so rapid Next-car cycling skips
      // decoding all intermediate `full` models; P2: prefetch Next car; downgrade distant rigs -> `light`!
      if (this.lastInspectorUpgradeId !== s.inspectorCarId) {
        const targetCarId = s.inspectorCarId;
        this.lastInspectorUpgradeId = targetCarId;
        if (this.inspectorUpgradeTimer) {
          clearTimeout(this.inspectorUpgradeTimer);
          this.inspectorUpgradeTimer = null;
        }
        const prewarmCtx = { renderer: ctx.renderer, camera: this.camera, scene: this.scene };
        const nextIdx = (carIdx + 1) % CARS.length;
        const nextCar = CARS[nextIdx];
        const prevIdx = (carIdx - 1 + CARS.length) % CARS.length;
        for (let i = 0; i < CARS.length; i++) {
          if (i !== carIdx && i !== nextIdx && i !== prevIdx) {
            const otherRig = this.rigs.get(CARS[i].id);
            if (otherRig && otherRig.currentTier === 'full') {
              void otherRig.downgradeTier('light');
            }
          }
        }
        this.inspectorUpgradeTimer = setTimeout(() => {
          this.inspectorUpgradeTimer = null;
          if (getState().inspectorCarId !== targetCarId) return;
          void rig.upgradeTier('full', 1, prewarmCtx, () => {
            this.shadowsDirty = true;
          });
          if (nextCar && this.lastPrefetchedFullId !== nextCar.id) {
            this.lastPrefetchedFullId = nextCar.id;
            void prefetchCarGlb(nextCar, 'full', 2);
          }
        }, 240);
      }

      // Gently pull inspected monolith slightly out and turn cleanly toward camera
      const centerPos = this.tmpVecA.set(bay.side * 1.15, 0, bay.z);
      const moved = rig.root.position.distanceToSquared(centerPos) > 0.0004 || Math.abs(rig.root.rotation.y) > 0.002;
      rig.root.position.lerp(centerPos, Math.min(1, dt * 5));
      const desiredRot = 0;
      rig.root.rotation.y += (desiredRot - rig.root.rotation.y) * Math.min(1, dt * 5);
      rig.setBodyPitchRoll(0, 0);
      mir.position.set(rig.root.position.x, -0.02, rig.root.position.z);
      mir.rotation.y = rig.root.rotation.y;
      if (moved) ctx.renderer.shadowMap.needsUpdate = true;

      // Hide ceiling/roof panels temporarily during extreme overhead Top view so camera never clips above roof
      const isTopCam = this.targetOrbitPitch > 1.25;
      this.hallLightGroup.children.forEach((child) => {
        if (child.position.y > 4.6) {
          child.visible = !isTopCam;
        }
      });

      // Slow idle rotation after pause
      if (!this.isDragging && !ctx.reducedMotion) {
        this.idleTimer += dt;
        if (this.idleTimer > 3.5) {
          this.targetOrbitYaw += dt * 0.16;
        }
      }

      this.orbitYaw += (this.targetOrbitYaw - this.orbitYaw) * Math.min(1, dt * 7);
      this.orbitPitch += (this.targetOrbitPitch - this.orbitPitch) * Math.min(1, dt * 7);
      this.orbitDist += (this.targetOrbitDist - this.orbitDist) * Math.min(1, dt * 7);

      const cx = centerPos.x + Math.sin(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist;
      const cy = Math.min(6.4, Math.max(0.55, 0.85 + Math.sin(this.orbitPitch) * this.orbitDist));
      const cz = centerPos.z + Math.cos(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist;
      // Offset look target slightly right on desktop so car frames cleanly left of the inspector panel
      const panelOffset = window.innerWidth > 859 ? 0.55 : 0;
      const targetLook = this.tmpVecB.set(centerPos.x + panelOffset * bay.side * 0.2, 0.78, centerPos.z);

      this.camPos.lerp(this.tmpVecC.set(cx, cy, cz), Math.min(1, dt * 8));
      this.camLook.lerp(targetLook, Math.min(1, dt * 8));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    // Phase 3: Walking the 9-stop Corridor Hall (02-hall.jpg, 03-bay.jpg)
    if (this.inspectorUpgradeTimer) {
      clearTimeout(this.inspectorUpgradeTimer);
      this.inspectorUpgradeTimer = null;
    }
    this.lastInspectorUpgradeId = null;
    this.positionCarsInBays(1);
    const stopFloat = Math.max(0, Math.min(8, progress * 8));
    const nearestBay = Math.round(stopFloat);
    if (nearestBay !== this.lastSyncedBay) {
      this.lastSyncedBay = nearestBay;
      setState({ activeBayIndex: nearestBay });
    }
    if (!this.hallUpgradeInFlight) {
      this.scheduleNextLightUpgrade(ctx, Math.max(0, nearestBay - 1));
    }

    // Smooth camera interpolation between entrance, 7 car bays, and far end (zero per-frame alloc)
    const writeStopPose = (idx: number, outPos: THREE.Vector3, outLook: THREE.Vector3): void => {
      if (idx <= 0) {
        outPos.set(0, 2.25, -3.2);
        outLook.set(0, 1.85, -36);
        return;
      }
      if (idx >= 8) {
        outPos.set(0, 2.35, -80.5);
        outLook.set(0, 1.8, -22);
        return;
      }
      const bay = this.bays[idx - 1];
      const carPose = this.getBayPose(idx - 1);
      const isPortrait = window.innerWidth < 860 && window.innerHeight > window.innerWidth;
      const camX = -bay.side * (isPortrait ? 3.2 : 2.65);
      const camZ = bay.z + (isPortrait ? 7.6 : 6.2);
      const camY = isPortrait ? 2.1 : 1.52;
      outPos.set(camX, camY, camZ);
      outLook.set(carPose.x * (isPortrait ? 0.92 : 0.72), isPortrait ? 1.15 : 1.12, bay.z);
    };

    const a = Math.floor(stopFloat);
    const b = Math.min(8, a + 1);
    const k = stopFloat - a;
    const sk = k * k * (3 - 2 * k);
    writeStopPose(a, this.tmpStopPosA, this.tmpStopLookA);
    writeStopPose(b, this.tmpStopPosB, this.tmpStopLookB);

    this.tmpVecA.lerpVectors(this.tmpStopPosA, this.tmpStopPosB, sk);
    this.tmpVecB.lerpVectors(this.tmpStopLookA, this.tmpStopLookB, sk);
    this.camPos.lerp(this.tmpVecA, Math.min(1, dt * 8));
    this.camLook.lerp(this.tmpVecB, Math.min(1, dt * 8));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  private scheduleNextLightUpgrade(ctx: EngineContext, focusIdx: number): void {
    const ordered: CarId[] = [];
    for (let offset = 0; offset < CARS.length; offset++) {
      const a = focusIdx + offset;
      const b = focusIdx - offset;
      if (a >= 0 && a < CARS.length) ordered.push(CARS[a].id);
      if (offset > 0 && b >= 0 && b < CARS.length) ordered.push(CARS[b].id);
    }
    const nextId = ordered.find((id) => {
      const r = this.rigs.get(id);
      return r && r.isGlbLoaded && r.currentTier === 'far';
    });
    if (!nextId) return;
    const targetRig = this.rigs.get(nextId);
    if (!targetRig) return;

    this.hallUpgradeInFlight = true;
    const prewarmCtx = { renderer: ctx.renderer, camera: this.camera, scene: this.scene };
    const prio = getState().showroomOpened ? 3 : 4;
    void targetRig
      .upgradeTier('light', prio, prewarmCtx, () => {
        this.shadowsDirty = true;
      })
      .finally(() => {
        this.hallUpgradeInFlight = false;
      });
  }

  public render(renderer: THREE.WebGLRenderer, width: number, height: number): void {
    const aspect = width / Math.max(1, height);
    if (Math.abs(this.camera.aspect - aspect) > 0.005) {
      this.camera.aspect = aspect;
      this.camera.fov = aspect < 0.85 ? 54 : 42;
      this.camera.updateProjectionMatrix();
    }
    renderer.render(this.scene, this.camera);
  }

  public getPrewarmTarget() {
    return { scene: this.scene, camera: this.camera };
  }

  public setVisible(visible: boolean): void {
    if (visible) return;
    if (this.inspectorUpgradeTimer) {
      clearTimeout(this.inspectorUpgradeTimer);
      this.inspectorUpgradeTimer = null;
    }
    if (!getState().inspectorCarId) {
      for (const rig of this.rigs.values()) {
        if (rig.currentTier === 'full') {
          void rig.downgradeTier('light');
        }
      }
      trimStaleHeavyCache(1);
    }
  }

  public dispose(): void {
    if (this.inspectorUpgradeTimer) {
      clearTimeout(this.inspectorUpgradeTimer);
      this.inspectorUpgradeTimer = null;
    }
    for (const rig of this.rigs.values()) rig.dispose();
    this.rigs.clear();
    for (const b of this.bays) b.wallMat.map?.dispose();
  }
}
