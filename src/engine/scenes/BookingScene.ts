import * as THREE from 'three';
import { CAR_BY_ID, getCarPaint } from '@/data/cars';
import { createCarRig, type CarRig } from '@/engine/carLoader';
import type { EngineContext, ScenePaneHandle } from '@/engine/engineCore';
import { trimStaleHeavyCache } from '@/engine/gltfDropIn';
import { setMaterialHeadlights, setMaterialTargetPaint, stepCarMaterials } from '@/engine/materialSystem';
import { getState } from '@/state/store';
import type { CarId } from '@/types/bayline';

/**
 * Booking Stage Scene ("Take one out" — 15-book.jpg, 16-pass.jpg).
 * Features a slanted color band matching the active car's paint/light color,
 * glossy dark reflective floor, ribbed dark shed back wall, smooth drive-away
 * animation when the demo pass is issued, and zero-network stage snapshot capture.
 */
function createRibWallTexture(): THREE.CanvasTexture {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#181d22';
  ctx.fillRect(0, 0, s, s);
  for (let x = 0; x < s; x += 24) {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, 0, 8, s);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x + 8, 0, 4, s);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  return tex;
}

export class BookingScene implements ScenePaneHandle {
  public id = 'book';
  public priority = 4;
  public element: HTMLElement | null = null;
  public isBuilt = false;
  public isVisible = false;
  public progress = 0;

  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.2, 80);
  private rigs = new Map<CarId, CarRig>();
  private mirrorGroup = new THREE.Group();
  private slashMat!: THREE.MeshBasicMaterial;
  private backTintMat!: THREE.MeshStandardMaterial;
  private stageLight!: THREE.PointLight;
  private tailTrailMat!: THREE.MeshBasicMaterial;

  private activeCarId: CarId = 'gt2';
  private carX = -1.6;
  private driveOut = false;
  private driveVel = 0;
  private driveTime = 0;
  private rendererRef: THREE.WebGLRenderer | null = null;

  public build(ctx: EngineContext): void {
    this.rendererRef = ctx.renderer;
    this.scene.background = new THREE.Color('#0a1014');
    this.scene.environment = ctx.envMap;

    const hemi = new THREE.HemisphereLight('#ffffff', '#10141a', 1.15);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight('#ffffff', 2.0);
    key.position.set(4, 11, 10);
    key.castShadow = !ctx.isTouch;
    this.scene.add(key);

    this.stageLight = new THREE.PointLight('#a8e000', 22, 26, 1.5);
    this.stageLight.position.set(-2, 3.8, -3);
    this.scene.add(this.stageLight);

    // Ribbed architectural backdrop tinted subtly by car color
    this.backTintMat = new THREE.MeshStandardMaterial({
      color: '#253010',
      map: createRibWallTexture(),
      roughness: 0.65,
      metalness: 0.45,
    });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(48, 20), this.backTintMat);
    backWall.position.set(0, 6.5, -5.5);
    this.scene.add(backWall);

    // Signature giant slanted colour slash across the backdrop (15-book.jpg / 16-pass.jpg)
    this.slashMat = new THREE.MeshBasicMaterial({ color: '#a8e000' });
    const slash = new THREE.Mesh(new THREE.PlaneGeometry(40, 2.75), this.slashMat);
    slash.position.set(0, 2.55, -5.2);
    slash.rotation.z = 0.21;
    this.scene.add(slash);

    // Glossy translucent floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(48, 28),
      new THREE.MeshStandardMaterial({
        color: '#0e1418',
        roughness: 0.14,
        metalness: 0.52,
        transparent: true,
        opacity: 0.68,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const sub = new THREE.Mesh(
      new THREE.PlaneGeometry(52, 32),
      new THREE.MeshBasicMaterial({ color: '#05080b' })
    );
    sub.rotation.x = -Math.PI / 2;
    sub.position.y = -4.2;
    this.scene.add(sub);

    // Red tail streak that flashes behind the departing car (16-pass.jpg!)
    this.tailTrailMat = new THREE.MeshBasicMaterial({
      color: '#ff2b1e',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });
    const trail = new THREE.Mesh(new THREE.PlaneGeometry(24, 0.28), this.tailTrailMat);
    trail.position.set(0, 0.65, -0.2);
    this.scene.add(trail);

    // Build ONLY initial featured car; remaining cars load lazily on selection
    this.ensureCarRig(this.activeCarId);
    this.scene.add(this.mirrorGroup);
    this.rebuildMirror();

    this.camera.position.set(0.3, 1.48, 8.8);
    this.camera.lookAt(-0.4, 1.05, 0);
  }

  private ensureCarRig(id: CarId): CarRig {
    let rig = this.rigs.get(id);
    if (rig) return rig;
    const car = CAR_BY_ID[id];
    const paint = getCarPaint(car, getState().paintsByCar[id]);
    rig = createCarRig(id, paint.id, 'front', 0.96, 'full', () => {
      if (id === this.activeCarId) {
        this.rebuildMirror();
        this.shadowsDirty = true;
      }
    });
    rig.root.rotation.y = Math.PI * 0.44;
    rig.root.position.set(-1.6, 0, 0);
    rig.root.visible = id === this.activeCarId;
    this.scene.add(rig.root);
    this.rigs.set(id, rig);
    this.shadowsDirty = true;
    return rig;
  }

  private shadowsDirty = true;

  private rebuildMirror(): void {
    this.mirrorGroup.clear();
    const rig = this.rigs.get(this.activeCarId);
    if (!rig) return;
    const c = rig.root.clone(true);
    c.visible = true;
    c.scale.set(1, -1, 1);
    c.position.set(this.carX, -0.02, 0);
    c.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.PlaneGeometry) {
        obj.visible = false;
      }
    });
    this.mirrorGroup.add(c);
  }

  public captureSnapshotDataUrl(): string | null {
    if (!this.rendererRef) return null;
    try {
      const r = this.rendererRef;
      const prevScissor = r.getScissorTest();
      const prevSize = new THREE.Vector2();
      r.getSize(prevSize);

      const snapCam = new THREE.PerspectiveCamera(32, 16 / 9, 0.2, 60);
      snapCam.position.set(0.3, 1.48, 8.8);
      snapCam.lookAt(-0.4, 0.88, 0);

      r.setScissorTest(false);
      r.setViewport(0, 0, prevSize.x, prevSize.y);
      r.render(this.scene, snapCam);
      const url = r.domElement.toDataURL('image/jpeg', 0.86);
      r.setScissorTest(prevScissor);
      return url;
    } catch {
      return null;
    }
  }

  public update(dt: number, _progress: number, _rect: DOMRect, ctx: EngineContext): void {
    const s = getState();
    const desiredCar = s.bookingCarId;
    if (desiredCar !== this.activeCarId) {
      this.activeCarId = desiredCar;
      this.carX = -7.2;
      this.driveOut = false;
      this.driveVel = 0;
      this.driveTime = 0;
      this.ensureCarRig(desiredCar);
      for (const [id, rig] of this.rigs) {
        rig.root.visible = id === desiredCar;
      }
      this.rebuildMirror();
      this.shadowsDirty = true;
    }
    if (this.shadowsDirty || this.driveOut) {
      ctx.renderer.shadowMap.needsUpdate = true;
      this.shadowsDirty = false;
    }

    if (s.bookingIssued && !this.driveOut) {
      this.driveOut = true;
      this.driveVel = 0.5;
      this.driveTime = 0;
    } else if (!s.bookingIssued && this.driveOut) {
      this.driveOut = false;
      this.carX = -6.5;
      this.driveVel = 0;
      this.driveTime = 0;
      this.tailTrailMat.opacity = 0;
    }

    const car = CAR_BY_ID[this.activeCarId];
    const paint = getCarPaint(car, s.paintsByCar[this.activeCarId]);
    const rig = this.rigs.get(this.activeCarId);
    if (rig) {
      rig.accentMat.color.set(paint.lightHex);
      setMaterialTargetPaint(rig.materials, paint, paint.lightHex);
      setMaterialHeadlights(rig.materials, s.headlightsOn);
      stepCarMaterials(rig.materials, dt);

      const accent = new THREE.Color(paint.lightHex);
      this.slashMat.color.lerp(accent, Math.min(1, dt * 6));
      this.stageLight.color.lerp(accent, Math.min(1, dt * 6));
      this.backTintMat.color.lerp(accent.clone().multiplyScalar(0.22), Math.min(1, dt * 6));

      if (this.driveOut) {
        this.driveTime += dt;
        this.driveVel += dt * 18;
        this.carX += this.driveVel * dt;
        rig.setWheelsRoll(this.driveTime * 28, 0);
        rig.setBodyPitchRoll(-0.025, 0);
        this.tailTrailMat.opacity = Math.max(0, Math.min(0.88, 1.3 - this.driveTime * 0.4));
      } else {
        this.carX += (-1.55 - this.carX) * Math.min(1, dt * 6);
        rig.setWheelsRoll(this.carX * 1.8, 0);
        rig.setBodyPitchRoll(0, 0);
        this.tailTrailMat.opacity = Math.max(0, this.tailTrailMat.opacity - dt * 2.5);
      }
      rig.root.position.x = this.carX;
      if (this.mirrorGroup.children[0]) {
        this.mirrorGroup.children[0].position.x = this.carX;
      }
    }
  }

  public render(renderer: THREE.WebGLRenderer, width: number, height: number): void {
    const aspect = width / Math.max(1, height);
    if (Math.abs(this.camera.aspect - aspect) > 0.005) {
      this.camera.aspect = aspect;
      this.camera.position.x = aspect < 1 ? -1.55 : 0.35;
      this.camera.position.z = aspect < 1 ? 10.6 : 8.8;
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
    trimStaleHeavyCache(0);
  }

  public dispose(): void {
    for (const r of this.rigs.values()) r.dispose();
  }
}
