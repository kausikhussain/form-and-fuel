import * as THREE from 'three';
import { CARS, getCarPaint } from '@/data/cars';
import { createCarRig, type CarRig } from '@/engine/carLoader';
import type { EngineContext, ScenePaneHandle } from '@/engine/engineCore';
import { stepCarMaterials } from '@/engine/materialSystem';
import type { CarId } from '@/types/bayline';

/** Shared acceleration curve rising quickly and flattening near 100 km/h (pseudocode #12) */
export function sharedSpeedCurve(normT: number): number {
  const x = Math.max(0, Math.min(1, normT));
  return 1 - Math.pow(1 - x, 2.25);
}

export interface RaceTelemetry {
  phase: 'idle' | 'countdown' | 'racing' | 'done';
  lampsLit: number; // 0..5
  clockSec: number;
  cars: {
    id: CarId;
    speedKmh: number;
    finished: boolean;
    rankLabel: string;
  }[];
}

function createRoadTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#dde0e5';
  ctx.fillRect(0, 0, w, h);

  // Subtle motion grain streaks
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = `rgba(120,126,136,${Math.random() * 0.08})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 40 + Math.random() * 140);
  }

  // Seven crisp lane dashed dividers
  ctx.fillStyle = '#ffffff';
  const lanes = 7;
  for (let i = 0; i <= lanes; i++) {
    const x = (i / lanes) * w;
    for (let y = 0; y < h; y += 160) {
      ctx.fillRect(x - 4, y + 20, 8, 72);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFlagLabelTexture(timeText: string, bgHex: string): THREE.CanvasTexture {
  const w = 256;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 92px "Archivo", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(timeText, w * 0.5, h * 0.52);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class RaceScene implements ScenePaneHandle {
  public id = 'race';
  public priority = 1;
  public element: HTMLElement | null = null;
  public isBuilt = false;
  public isVisible = false;
  public progress = 0;

  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.2, 160);
  private camTargetPos = new THREE.Vector3();
  private rigs: CarRig[] = [];
  private flags: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; lastText: string }[] = [];
  private roadTex!: THREE.CanvasTexture;
  private startLineGroup = new THREE.Group();

  private phase: RaceTelemetry['phase'] = 'idle';
  private timer = 0;
  private raceClock = 0;
  private roadOffset = 0;
  private lastUiEmit = 0;
  private hasAutoStarted = false;
  private onTelemetry?: (t: RaceTelemetry) => void;
  private onLamp?: (go: boolean) => void;
  private lastLampCount = 0;

  constructor(onTelemetry?: (t: RaceTelemetry) => void, onLamp?: (go: boolean) => void) {
    this.onTelemetry = onTelemetry;
    this.onLamp = onLamp;
  }

  public build(ctx: EngineContext): void {
    this.scene.background = new THREE.Color('#eceef1');
    this.scene.fog = new THREE.Fog('#eceef1', 26, 62);
    this.scene.environment = ctx.envMap;

    const hemi = new THREE.HemisphereLight('#ffffff', '#cfd5de', 1.65);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fffbf2', 2.2);
    sun.position.set(8, 22, 16);
    sun.castShadow = !ctx.isTouch;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -16;
    sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 16;
    sun.shadow.camera.bottom = -16;
    this.scene.add(sun);

    // Moving daylight asphalt strip
    this.roadTex = createRoadTexture();
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(21, 90),
      new THREE.MeshStandardMaterial({ map: this.roadTex, roughness: 0.78, metalness: 0.05 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -18);
    road.receiveShadow = true;
    this.scene.add(road);

    // Painted starting line labels across the asphalt (07-race.jpg)
    const lineMat = new THREE.MeshBasicMaterial({ color: '#1b1f26' });
    const startBar = new THREE.Mesh(new THREE.PlaneGeometry(20.5, 0.14), lineMat);
    startBar.rotation.x = -Math.PI / 2;
    startBar.position.set(0, 0.012, 2.3);
    this.startLineGroup.add(startBar);
    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = 2048;
    labelCanvas.height = 128;
    const lctx = labelCanvas.getContext('2d')!;
    lctx.clearRect(0, 0, 2048, 128);
    lctx.fillStyle = '#1b1f26';
    lctx.font = '800 54px "Archivo", system-ui, sans-serif';
    lctx.textAlign = 'center';
    lctx.textBaseline = 'middle';
    CARS.forEach((c, idx) => {
      lctx.fillText(c.shortName, ((idx + 0.5) / 7) * 2048, 64);
    });
    const labelTex = new THREE.CanvasTexture(labelCanvas);
    labelTex.colorSpace = THREE.SRGBColorSpace;
    const labelStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(20.2, 1.3),
      new THREE.MeshBasicMaterial({ map: labelTex, transparent: true })
    );
    labelStrip.rotation.x = -Math.PI / 2;
    labelStrip.position.set(0, 0.014, 3.05);
    this.startLineGroup.add(labelStrip);
    this.scene.add(this.startLineGroup);

    // Seven real 3D vehicles side-by-side facing camera (+Z toward viewer, racing downstrip!)
    CARS.forEach((car, i) => {
      const paint = getCarPaint(car, car.racePaintId);
      const rig = createCarRig(
        car.id,
        paint.id,
        'front',
        0.86,
        'far',
        (loadedRig) => {
          void loadedRig.upgradeTier('light', 3);
        },
        1
      );
      const laneX = (i - 3) * 2.85;
      rig.root.position.set(laneX, 0, 0);
      rig.root.rotation.y = 0; // face viewer (+Z)
      this.scene.add(rig.root);
      this.rigs.push(rig);

      // Colored ground trailing streak/flag behind each car
      const fMat = new THREE.MeshBasicMaterial({
        map: createFlagLabelTexture(car.zeroToHundredDisplay.replace(' s', ''), car.raceColor),
        transparent: true,
        opacity: 0.94,
      });
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.8), fMat);
      flag.rotation.x = -Math.PI / 2;
      flag.position.set(laneX, 0.02, -3.5);
      this.scene.add(flag);
      this.flags.push({ mesh: flag, mat: fMat, lastText: car.zeroToHundredDisplay });
    });

    this.camera.position.set(0, 4.4, 15.8);
    this.camera.lookAt(0, 0.6, -2.5);

    if (ctx.reducedMotion) {
      this.jumpToFinish();
    }
  }

  public startRace(): void {
    this.phase = 'countdown';
    this.timer = 0;
    this.raceClock = 0;
    this.roadOffset = 0;
    this.lastLampCount = 0;
    this.startLineGroup.position.z = 0;
    this.emitTelemetry();
  }

  public jumpToFinish(): void {
    this.phase = 'done';
    this.raceClock = 4.6;
    this.emitTelemetry();
  }

  private getRankLabels(): string[] {
    const times = CARS.map((c) => c.zeroToHundredSec);
    return times.map((t) => {
      const faster = times.filter((x) => x < t - 0.001).length;
      const rank = faster + 1;
      if (rank === 1) return 'First';
      if (rank === 2) return '2nd';
      if (rank === 3) return '3rd';
      return `${rank}th`;
    });
  }

  private emitTelemetry(): void {
    if (!this.onTelemetry) return;
    const ranks = this.getRankLabels();
    const lampsLit =
      this.phase === 'countdown' ? Math.min(5, Math.floor(this.timer / 0.35) + 1) : 0;
    this.onTelemetry({
      phase: this.phase,
      lampsLit,
      clockSec: this.raceClock,
      cars: CARS.map((c, i) => {
        if (this.phase === 'idle' || this.phase === 'countdown') {
          return { id: c.id, speedKmh: 0, finished: false, rankLabel: '' };
        }
        const normT = Math.min(1, this.raceClock / c.zeroToHundredSec);
        const speedKmh = Math.round(100 * sharedSpeedCurve(normT));
        const finished = this.raceClock >= c.zeroToHundredSec;
        return {
          id: c.id,
          speedKmh: finished ? 100 : speedKmh,
          finished,
          rankLabel: finished ? ranks[i] : '',
        };
      }),
    });
  }

  public update(dt: number, _progress: number, rect: DOMRect, ctx: EngineContext): void {
    if (!this.hasAutoStarted && rect.top < window.innerHeight * 0.65 && rect.bottom > window.innerHeight * 0.35) {
      this.hasAutoStarted = true;
      if (ctx.reducedMotion) {
        this.jumpToFinish();
      } else {
        this.startRace();
      }
    }

    if (this.phase === 'countdown') {
      this.timer += dt;
      const lit = Math.min(5, Math.floor(this.timer / 0.35) + 1);
      if (lit !== this.lastLampCount) {
        this.lastLampCount = lit;
        this.onLamp?.(false);
      }
      if (this.timer >= 2.05) {
        this.phase = 'racing';
        this.raceClock = 0;
        this.onLamp?.(true);
      }
    } else if (this.phase === 'racing') {
      this.raceClock += dt;
      this.roadOffset += dt * 2.15;
      this.roadTex.offset.y = this.roadOffset;
      this.startLineGroup.position.z = -this.raceClock * 11;

      if (this.raceClock >= 4.65) {
        this.phase = 'done';
        this.raceClock = 4.65;
        this.emitTelemetry();
      }
    } else if (this.phase === 'done') {
      this.roadTex.offset.y += dt * 0.35;
    }

    // Update car z-positions & trailing color ribbons
    const maxSec = 4.5;
    CARS.forEach((car, i) => {
      const rig = this.rigs[i];
      const f = this.flags[i];
      const laneX = (i - 3) * 2.85;
      let normDist = 0;
      if (this.phase === 'racing' || this.phase === 'done') {
        const t = Math.min(car.zeroToHundredSec, this.raceClock);
        const speedNorm = sharedSpeedCurve(t / car.zeroToHundredSec);
        // Lead proportionally to speed curve and finish ahead when faster
        const finishLead = this.raceClock >= car.zeroToHundredSec ? (maxSec - car.zeroToHundredSec) * 1.1 : 0;
        normDist = (speedNorm * (this.raceClock / maxSec) * 5.8) + finishLead * 1.15;
      }
      const carZ = Math.min(5.2, -1.6 + normDist * 1.15);
      rig.root.position.set(laneX, 0, carZ);
      rig.setWheelsRoll(this.raceClock * 22, 0);
      rig.setBodyPitchRoll(this.phase === 'racing' ? -0.02 : 0, 0);
      stepCarMaterials(rig.materials, dt);

      // Trailing colored ground ribbon extending behind the car
      const ribLen = Math.max(0.8, 3.0 + carZ * 0.55);
      f.mesh.scale.set(1, ribLen / 2.8, 1);
      f.mesh.position.set(laneX, 0.02, carZ - 2.35 - ribLen * 0.32);
    });

    // Pull camera back adaptively on narrow screens so all 7 lanes fit cleanly with margin
    const aspect = Math.max(0.45, rect.width / Math.max(1, rect.height));
    const camZ = aspect < 1.2 ? 32.0 / Math.max(0.75, aspect) : 24.5;
    const camY = aspect < 1.2 ? 10.5 : 6.4;
    const camTarget = this.camTargetPos || (this.camTargetPos = new THREE.Vector3());
    camTarget.set(0, camY, camZ);
    this.camera.position.lerp(camTarget, Math.min(1, dt * 6));
    this.camera.lookAt(0, 0.25, 0.4);

    this.lastUiEmit += dt;
    if (this.phase === 'racing' || this.phase === 'countdown') {
      ctx.renderer.shadowMap.needsUpdate = true;
    }
    if (this.lastUiEmit > 0.05 && this.phase !== 'idle') {
      this.lastUiEmit = 0;
      this.emitTelemetry();
    }
  }

  public render(renderer: THREE.WebGLRenderer, width: number, height: number): void {
    const aspect = width / Math.max(1, height);
    if (Math.abs(this.camera.aspect - aspect) > 0.005) {
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
    }
    renderer.render(this.scene, this.camera);
  }

  public getPrewarmTarget() {
    return { scene: this.scene, camera: this.camera };
  }

  public dispose(): void {
    for (const r of this.rigs) r.dispose();
    this.roadTex?.dispose();
    for (const f of this.flags) f.mat.map?.dispose();
  }
}
