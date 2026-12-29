import * as THREE from 'three';
import { CAR_BY_ID, getCarPaint, WIND_TUNNEL_ORDER } from '@/data/cars';
import { getActiveQualityPreset } from '@/engine/quality';
import { createCarRig, type CarRig } from '@/engine/carLoader';
import type { EngineContext, ScenePaneHandle } from '@/engine/engineCore';
import { trimStaleHeavyCache } from '@/engine/gltfDropIn';
import { getState } from '@/state/store';
import { setMaterialTargetPaint, stepCarMaterials } from '@/engine/materialSystem';
import type { CarId } from '@/types/bayline';

/**
 * Wind Tunnel Scene (08-wind-tunnel.jpg, 09-pressure.jpg).
 * Features 420 animated airflow streamline threads on desktop (240 on touch)
 * flowing smoothly over the actual vehicle silhouette dimensions, with blue
 * low-pressure streaks over roof/mirrors and red wake trails behind the tail,
 * pointer-reactive plume deflection, floor turntable ring, mirror reflection,
 * and illustrative pressure-shader toggle.
 */
interface StreamlineDef {
  y0: number;
  z0: number; // lateral offset (X in tunnel space: car faces -X/+X in side view!)
  speed: number;
  phase: number;
  wakeAmp: number;
}

export class WindTunnelScene implements ScenePaneHandle {
  public id = 'wind-tunnel';
  public priority = 2;
  public element: HTMLElement | null = null;
  public isBuilt = false;
  public isVisible = false;
  public progress = 0;

  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.2, 120);
  private rigs = new Map<CarId, CarRig>();
  private mirrorGroup = new THREE.Group();
  private activeCarId: CarId = 'sf90';
  private activePressure = false;

  // Smoke streamlines
  private lineCount = 420;
  private segsPerLine = 32;
  private defs: StreamlineDef[] = [];
  private lineGeo!: THREE.BufferGeometry;
  private linePos!: Float32Array;
  private lineCol!: Float32Array;
  private smokeLines!: THREE.LineSegments;
  private flowTime = 0;
  private pointerY = 0.85;
  private pointerStrength = 0;
  private revealX = -6;

  public build(ctx: EngineContext): void {
    this.scene.background = new THREE.Color('#030916');
    this.scene.fog = new THREE.FogExp2('#030916', 0.032);
    this.scene.environment = ctx.envMap;

    const hemi = new THREE.HemisphereLight('#78a8eb', '#0b1322', 0.9);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight('#dcebff', 2.4);
    key.position.set(-4, 10, 8);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#4f86d6', 1.5);
    rim.position.set(6, 5, -7);
    this.scene.add(rim);

    // Dark glossy floor with subtle turntable arc rings matching 08-wind-tunnel.jpg
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 42),
      new THREE.MeshStandardMaterial({
        color: '#060c18',
        roughness: 0.16,
        metalness: 0.55,
        transparent: true,
        opacity: 0.72,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    const sub = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 50),
      new THREE.MeshBasicMaterial({ color: '#02050d' })
    );
    sub.rotation.x = -Math.PI / 2;
    sub.position.y = -4.5;
    this.scene.add(sub);

    // Turntable circular hairline ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.65, 4.7, 96),
      new THREE.MeshBasicMaterial({ color: '#6b88b8', transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.015;
    this.scene.add(ring);

    // Rolling road belt pad under car
    const belt = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.55),
      new THREE.MeshBasicMaterial({ color: '#0c1320', transparent: true, opacity: 0.85 })
    );
    belt.rotation.x = -Math.PI / 2;
    belt.position.y = 0.01;
    this.scene.add(belt);

    // Load ONLY active car initially; other wind-tunnel cars load lazily when selected
    this.ensureCarRig(this.activeCarId);
    this.scene.add(this.mirrorGroup);
    this.rebuildMirror();

    // Build flowing streamline geometry scaled by quality preset
    this.lineCount = getActiveQualityPreset().windParticles;
    this.defs = [];
    for (let i = 0; i < this.lineCount; i++) {
      const u = i / this.lineCount;
      this.defs.push({
        y0: 0.1 + Math.pow(u, 0.85) * 2.55 + (Math.random() - 0.5) * 0.12,
        z0: (Math.random() - 0.5) * 2.35,
        speed: 0.85 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        wakeAmp: 0.08 + Math.random() * 0.28,
      });
    }

    const totalVerts = this.lineCount * this.segsPerLine * 2;
    this.linePos = new Float32Array(totalVerts * 3);
    this.lineCol = new Float32Array(totalVerts * 3);
    this.lineGeo = new THREE.BufferGeometry();
    this.lineGeo.setAttribute('position', new THREE.BufferAttribute(this.linePos, 3));
    this.lineGeo.setAttribute('color', new THREE.BufferAttribute(this.lineCol, 3));

    const lineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.smokeLines = new THREE.LineSegments(this.lineGeo, lineMat);
    this.scene.add(this.smokeLines);

    this.camera.position.set(0.0, 1.45, 9.2);
    this.camera.lookAt(0, 1.35, 0);
  }

  private rebuildMirror(): void {
    this.mirrorGroup.clear();
    const rig = this.rigs.get(this.activeCarId);
    if (!rig) return;
    const clone = rig.root.clone(true);
    clone.visible = true;
    clone.scale.set(1, -1, 1);
    clone.position.y = -0.02;
    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (obj.geometry instanceof THREE.PlaneGeometry) obj.visible = false;
      }
    });
    this.mirrorGroup.add(clone);
  }

  public setPointerY(normY: number): void {
    this.pointerY = 0.2 + (1 - normY) * 1.9;
    this.pointerStrength = 1.0;
  }

  private ensureCarRig(carId: CarId): CarRig {
    let rig = this.rigs.get(carId);
    if (rig) return rig;
    const spec = CAR_BY_ID[carId];
    const paint = getCarPaint(spec, getState().paintsByCar[carId]);
    rig = createCarRig(carId, paint.id, 'front', 0.92, 'full', () => {
      if (carId === this.activeCarId) this.rebuildMirror();
    });
    rig.root.rotation.y = -Math.PI * 0.5;
    rig.root.position.set(0, 0, -0.2);
    rig.root.visible = carId === this.activeCarId;
    this.scene.add(rig.root);
    this.rigs.set(carId, rig);
    return rig;
  }

  public update(dt: number, _progress: number, _rect: DOMRect, ctx: EngineContext): void {
    const s = getState();
    const carId = WIND_TUNNEL_ORDER.includes(s.windTunnelCarId) ? s.windTunnelCarId : 'sf90';
    if (carId !== this.activeCarId) {
      this.activeCarId = carId;
      this.revealX = -5.5;
      this.ensureCarRig(carId);
      for (const [id, rig] of this.rigs) {
        rig.root.visible = id === carId;
      }
      this.rebuildMirror();
    }

    const activeRig = this.rigs.get(this.activeCarId);
    if (activeRig) {
      const spec = CAR_BY_ID[this.activeCarId];
      const paint = getCarPaint(spec, s.paintsByCar[this.activeCarId]);
      setMaterialTargetPaint(activeRig.materials, paint, paint.lightHex);
      stepCarMaterials(activeRig.materials, dt);
      if (this.activePressure !== s.showPressure) {
        this.activePressure = s.showPressure;
        activeRig.setPressureMode(this.activePressure);
        this.rebuildMirror();
      }
    }

    if (!ctx.reducedMotion) {
      this.flowTime += dt;
      this.revealX = Math.min(8, this.revealX + dt * 5.2);
      this.pointerStrength = Math.max(0, this.pointerStrength - dt * 1.2);
    } else {
      this.revealX = 8;
    }

    const spec = CAR_BY_ID[this.activeCarId];
    const halfL = spec.dimensionsM.length * 0.5;
    const carH = spec.dimensionsM.height;

    // Trace illustrative airflow streamlines cleanly over each vehicle's silhouette
    let vIdx = 0;
    const pos = this.linePos;
    const col = this.lineCol;
    const xStart = -6.8;
    const xEnd = 6.8;

    for (let i = 0; i < this.lineCount; i++) {
      const d = this.defs[i];
      const latFactor = Math.exp(-Math.pow(d.z0 / (spec.dimensionsM.width * 0.58), 2));

      const evalPoint = (u: number): [number, number, number, number] => {
        const x = xStart + (xEnd - xStart) * u;
        // Body contour envelope (car nose at -halfL, tail at +halfL)
        let yLift = 0;
        let wakeTurb = 0;
        if (x > -halfL - 0.5 && x < halfL + 0.5) {
          const xn = (x + halfL) / (halfL * 2); // 0 = nose, 1 = tail
          const profileH =
            xn < 0
              ? 0
              : xn < 0.25
                ? (xn / 0.25) * 0.42
                : xn < 0.55
                  ? 0.42 + ((xn - 0.25) / 0.3) * 0.58
                  : xn < 0.85
                    ? 1.0 - ((xn - 0.55) / 0.3) * 0.32
                    : Math.max(0, 0.68 - ((xn - 0.85) / 0.15) * 0.35);
          const bodyTop = profileH * carH * latFactor;
          if (d.y0 < bodyTop + 0.85) {
            const closeness = Math.max(0, 1 - Math.abs(d.y0 - bodyTop * 0.45) / (carH + 0.8));
            yLift = Math.max(0, bodyTop + 0.08 - d.y0) * closeness * 1.15;
          }
        }
        // Wake vortex curl behind tail (+halfL)
        if (x > halfL * 0.65) {
          const wt = (x - halfL * 0.65) / 4.2;
          wakeTurb =
            Math.sin(x * 2.8 - this.flowTime * 9.5 * d.speed + d.phase) *
            d.wakeAmp *
            latFactor *
            Math.min(1, wt * 1.6) *
            Math.max(0, 1 - Math.abs(d.y0 - carH * 0.6) / 1.15);
        }

        // Interactive cursor plume wave
        const ptrProx = Math.exp(-Math.pow((d.y0 - this.pointerY) / 0.42, 2)) * this.pointerStrength;
        const ptrWave = Math.sin(x * 1.8 - this.flowTime * 6.0) * 0.16 * ptrProx;

        const y = Math.max(0.05, d.y0 + yLift + wakeTurb + ptrWave);
        const pulse = 0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(u * 12 - this.flowTime * 5.2 * d.speed + d.phase)), 2.5);
        return [x, y, d.z0, pulse * (x < this.revealX ? 1.0 : 0.25)];
      };

      for (let sIdx = 0; sIdx < this.segsPerLine; sIdx++) {
        const u0 = sIdx / this.segsPerLine;
        const u1 = (sIdx + 1) / this.segsPerLine;
        const [x0, y0, z0, p0] = evalPoint(u0);
        const [x1, y1, z1, p1] = evalPoint(u1);

        const isWake = x0 > halfL * 0.72 && d.y0 < carH * 1.05 && latFactor > 0.35;
        const r = isWake ? 0.92 : 0.32 + p0 * 0.58;
        const g = isWake ? 0.24 : 0.62 + p0 * 0.36;
        const b = isWake ? 0.22 : 0.96;

        pos[vIdx * 3] = x0;
        pos[vIdx * 3 + 1] = y0;
        pos[vIdx * 3 + 2] = z0;
        col[vIdx * 3] = r * p0;
        col[vIdx * 3 + 1] = g * p0;
        col[vIdx * 3 + 2] = b * p0;
        vIdx++;

        pos[vIdx * 3] = x1;
        pos[vIdx * 3 + 1] = y1;
        pos[vIdx * 3 + 2] = z1;
        col[vIdx * 3] = r * p1;
        col[vIdx * 3 + 1] = g * p1;
        col[vIdx * 3 + 2] = b * p1;
        vIdx++;
      }
    }

    (this.lineGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.lineGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }

  public render(renderer: THREE.WebGLRenderer, width: number, height: number): void {
    const aspect = width / Math.max(1, height);
    if (Math.abs(this.camera.aspect - aspect) > 0.005) {
      this.camera.aspect = aspect;
      this.camera.position.z = aspect < 0.9 ? 11.2 : 7.6;
      this.camera.updateProjectionMatrix();
    }
    renderer.render(this.scene, this.camera);
  }

  public getPrewarmTarget() {
    return { scene: this.scene, camera: this.camera };
  }

  public setVisible(visible: boolean): void {
    if (visible) return;
    for (const [id, rig] of [...this.rigs.entries()]) {
      if (id !== this.activeCarId) {
        this.scene.remove(rig.root);
        rig.dispose();
        this.rigs.delete(id);
      }
    }
    trimStaleHeavyCache(1);
  }

  public dispose(): void {
    for (const r of this.rigs.values()) r.dispose();
    this.lineGeo?.dispose();
  }
}
