import * as THREE from 'three';
import { CARS, getCarPaint } from '@/data/cars';
import { setMaterialHeadlights, stepCarMaterials } from '@/engine/materialSystem';
import { createCarRig, type CarRig } from '@/engine/carLoader';
import type { EngineContext, ScenePaneHandle } from '@/engine/engineCore';

/**
 * All Seven — Top-Down Day-to-Night Car Park (13-all-seven.jpg, 14-all-seven-night.jpg).
 * Scrolling maps directly to sun altitude / sky tint / headlight cone activation.
 */
function createBeamConeTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, 'rgba(255, 250, 232, 0.72)');
  grad.addColorStop(0.35, 'rgba(220, 235, 255, 0.28)');
  grad.addColorStop(1.0, 'rgba(200, 220, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(w * 0.34, 0);
  ctx.lineTo(w * 0.66, 0);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createTailGlowTexture(): THREE.CanvasTexture {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s * 0.48);
  g.addColorStop(0, 'rgba(255, 36, 28, 0.85)');
  g.addColorStop(1, 'rgba(255, 20, 10, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export class AllSevenScene implements ScenePaneHandle {
  public id = 'all-seven';
  public priority = 3;
  public element: HTMLElement | null = null;
  public trackElement: HTMLElement | null = null;
  public isBuilt = false;
  public isVisible = false;
  public progress = 0;

  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(28, 16 / 9, 0.5, 120);
  private rigs: CarRig[] = [];
  private headlightBeams: THREE.MeshBasicMaterial[] = [];
  private tailGlows: THREE.MeshBasicMaterial[] = [];
  private groundMat!: THREE.MeshStandardMaterial;
  private bayLineMat!: THREE.MeshBasicMaterial;
  private hemi!: THREE.HemisphereLight;
  private sun!: THREE.DirectionalLight;

  private mouseX = 0;
  private mouseY = 0;

  public build(ctx: EngineContext): void {
    this.scene.background = new THREE.Color('#eceef1');
    this.scene.environment = ctx.envMap;

    this.hemi = new THREE.HemisphereLight('#ffffff', '#c5ccd6', 1.6);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight('#fffdf6', 2.1);
    this.sun.position.set(10, 26, 8);
    this.sun.castShadow = !ctx.isTouch;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.left = -16;
    this.sun.shadow.camera.right = 16;
    this.sun.shadow.camera.top = 12;
    this.sun.shadow.camera.bottom = -12;
    this.scene.add(this.sun);

    this.groundMat = new THREE.MeshStandardMaterial({
      color: '#ebedf0',
      roughness: 0.88,
      metalness: 0.04,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(56, 36), this.groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    this.bayLineMat = new THREE.MeshBasicMaterial({ color: '#b8bec7', transparent: true, opacity: 0.78 });
    const beamTex = createBeamConeTexture();
    const tailTex = createTailGlowTexture();

    // 7 parking bays aligned horizontally matching 13-all-seven.jpg (real 3D overhead!)
    CARS.forEach((car, i) => {
      const bx = (i - 3) * 2.9;
      const paint = getCarPaint(car, car.allSevenPaintId);
      const rig = createCarRig(car.id, paint.id, 'flat', 0.96, 'light');
      rig.root.position.set(bx, 0, -1.65);
      rig.root.rotation.y = 0; // noses facing down-screen (+Z)
      this.scene.add(rig.root);
      this.rigs.push(rig);

      // Left parking bay line + T-cap
      const lineL = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 6.2), this.bayLineMat);
      lineL.rotation.x = -Math.PI / 2;
      lineL.position.set(bx - 1.45, 0.012, -1.6);
      this.scene.add(lineL);

      const cap = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.08), this.bayLineMat);
      cap.rotation.x = -Math.PI / 2;
      cap.position.set(bx - 1.45, 0.012, 1.5);
      this.scene.add(cap);

      if (i === 6) {
        const lineR = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 6.2), this.bayLineMat);
        lineR.rotation.x = -Math.PI / 2;
        lineR.position.set(bx + 1.45, 0.012, -1.6);
        this.scene.add(lineR);
      }

      // Soft night headlight cone pointing toward the car's painted name below
      const beamMat = new THREE.MeshBasicMaterial({
        map: beamTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 6.5), beamMat);
      beam.rotation.x = -Math.PI / 2;
      beam.position.set(bx, 0.02, 3.85);
      this.scene.add(beam);
      this.headlightBeams.push(beamMat);

      // Subtle red rear tail glow behind each car
      const tMat = new THREE.MeshBasicMaterial({
        map: tailTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const tGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), tMat);
      tGlow.rotation.x = -Math.PI / 2;
      tGlow.position.set(bx, 0.018, -4.1);
      this.scene.add(tGlow);
      this.tailGlows.push(tMat);
    });

    this.camera.position.set(0, 26.5, 2.6);
    this.camera.lookAt(0, 0, 0.5);
  }

  public setMouseParallax(nx: number, ny: number): void {
    this.mouseX = nx;
    this.mouseY = ny;
  }

  private camTargetPos = new THREE.Vector3(0, 26.2, 2.2);
  private readonly dayBg = new THREE.Color('#eceef1');
  private readonly duskBg = new THREE.Color('#303846');
  private readonly nightBg = new THREE.Color('#090d14');
  private readonly bgColor = new THREE.Color('#eceef1');
  private lastSunProg = -1;

  public update(dt: number, progress: number, _rect: DOMRect, ctx: EngineContext): void {
    // k: 0 = daylight (13-all-seven.jpg), 1 = deep night (14-all-seven-night.jpg)
    const k = Math.max(0, Math.min(1, progress));
    if (k < 0.5) {
      this.bgColor.copy(this.dayBg).lerp(this.duskBg, k * 2);
    } else {
      this.bgColor.copy(this.duskBg).lerp(this.nightBg, (k - 0.5) * 2);
    }

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(this.bgColor);
    } else {
      this.scene.background = this.bgColor;
    }
    this.groundMat.color.copy(this.bgColor);
    this.bayLineMat.color.set(k > 0.5 ? '#5c6678' : '#b8bec7');
    this.hemi.intensity = 1.65 - k * 1.28;
    this.sun.intensity = 2.1 - k * 1.9;
    this.sun.position.set(10 - k * 16, 26 - k * 18, 8);
    if (Math.abs(k - this.lastSunProg) > 0.002) {
      this.lastSunProg = k;
      ctx.renderer.shadowMap.needsUpdate = true;
    }

    // Cars switch on headlights & rear glow sequentially across dusk
    CARS.forEach((_, i) => {
      const thresh = 0.28 + i * 0.075;
      const lit = Math.max(0, Math.min(1, (k - thresh) / 0.14));
      this.headlightBeams[i].opacity = lit * 0.85;
      this.tailGlows[i].opacity = lit * 0.72;
      const rig = this.rigs[i];
      if (rig) {
        setMaterialHeadlights(rig.materials, lit > 0.25);
        stepCarMaterials(rig.materials, dt);
      }
    });

    // Subtle eye parallax above flat ground
    const px = ctx.reducedMotion ? 0 : this.mouseX * 1.1;
    const py = ctx.reducedMotion ? 0 : this.mouseY * 0.65;
    this.camTargetPos.set(px, 26.2, 2.2 + py);
    this.camera.position.lerp(this.camTargetPos, Math.min(1, dt * 6));
    this.camera.lookAt(0, 0, 0.8);
  }

  public render(renderer: THREE.WebGLRenderer, width: number, height: number): void {
    const aspect = width / Math.max(1, height);
    if (Math.abs(this.camera.aspect - aspect) > 0.005) {
      this.camera.aspect = aspect;
      this.camera.fov = aspect < 1.1 ? 42 : 28;
      this.camera.updateProjectionMatrix();
    }
    renderer.render(this.scene, this.camera);
  }

  public getPrewarmTarget() {
    return { scene: this.scene, camera: this.camera };
  }

  public dispose(): void {
    for (const r of this.rigs) r.dispose();
  }
}
