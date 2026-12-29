import * as CANNON from 'cannon-es';
import * as THREE from 'three';
import { CAR_BY_ID, getCarPaint } from '@/data/cars';
import { createCarRig, type CarRig } from '@/engine/carLoader';
import type { EngineContext, ScenePaneHandle } from '@/engine/engineCore';
import { setMaterialHeadlights, setMaterialTargetPaint, stepCarMaterials } from '@/engine/materialSystem';
import { getState, setState } from '@/state/store';
import type { CarId } from '@/types/bayline';

/**
 * The End — Physics-Powered BAYLINE Finale (17-the-end.jpg).
 * Seven independent brushed-silver 3D extruded letters with three-stripe
 * motorsport edges (blue / red / pale blue) standing as cannon-es rigid bodies.
 * Press/tap anywhere on the dark floor and the selected car steers there
 * realistically (turning toward target, braking on arrival, reversing when
 * target is behind) while knocking letters over and painting a glowing trail.
 */
const LETTERS = ['B', 'A', 'Y', 'L', 'I', 'N', 'E'] as const;

interface LetterObj {
  char: string;
  mesh: THREE.Group;
  body: CANNON.Body;
  homePos: THREE.Vector3;
  fallen: boolean;
}

function buildLetterShape(char: string): THREE.Shape[] {
  const s = new THREE.Shape();
  const hole = (pts: [number, number][]) => {
    const p = new THREE.Path();
    p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
    p.closePath();
    return p;
  };
  const poly = (pts: [number, number][]) => {
    s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    s.closePath();
    return s;
  };

  if (char === 'B') {
    poly([[-0.85, -1.2], [0.45, -1.2], [0.88, -0.82], [0.88, -0.25], [0.52, 0.0], [0.80, 0.25], [0.80, 0.85], [0.42, 1.2], [-0.85, 1.2]]);
    s.holes.push(hole([[-0.35, 0.22], [0.28, 0.22], [0.35, 0.45], [0.35, 0.72], [0.24, 0.82], [-0.35, 0.82]]));
    s.holes.push(hole([[-0.35, -0.82], [0.32, -0.82], [0.42, -0.68], [0.42, -0.35], [0.28, -0.22], [-0.35, -0.22]]));
    return [s];
  }
  if (char === 'A') {
    poly([[-0.98, -1.2], [-0.46, -1.2], [-0.26, -0.58], [0.26, -0.58], [0.46, -1.2], [0.98, -1.2], [0.28, 1.2], [-0.28, 1.2]]);
    s.holes.push(hole([[-0.14, -0.18], [0.14, -0.18], [0.0, 0.56]]));
    return [s];
  }
  if (char === 'Y') {
    return [poly([[-0.26, -1.2], [0.26, -1.2], [0.26, -0.15], [0.92, 1.2], [0.38, 1.2], [0.0, 0.38], [-0.38, 1.2], [-0.92, 1.2], [-0.26, -0.15]])];
  }
  if (char === 'L') {
    return [poly([[-0.76, -1.2], [0.76, -1.2], [0.76, -0.76], [-0.24, -0.76], [-0.24, 1.2], [-0.76, 1.2]])];
  }
  if (char === 'I') {
    return [poly([[-0.28, -1.2], [0.28, -1.2], [0.28, 1.2], [-0.28, 1.2]])];
  }
  if (char === 'N') {
    return [poly([[-0.82, -1.2], [-0.34, -1.2], [-0.34, 0.35], [0.36, -1.2], [0.82, -1.2], [0.82, 1.2], [0.34, 1.2], [0.34, -0.35], [-0.36, 1.2], [-0.82, 1.2]])];
  }
  // E
  return [poly([[-0.78, -1.2], [0.76, -1.2], [0.76, -0.76], [-0.28, -0.76], [-0.28, -0.2], [0.58, -0.2], [0.58, 0.22], [-0.28, 0.22], [-0.28, 0.76], [0.76, 0.76], [0.76, 1.2], [-0.78, 1.2]])];
}

function buildLetterMesh(char: string, w: number, h: number, d: number): THREE.Group {
  const g = new THREE.Group();
  const faceMat = new THREE.MeshStandardMaterial({
    color: '#d8dee8',
    metalness: 0.76,
    roughness: 0.26,
  });
  const stripeCanvas = document.createElement('canvas');
  stripeCanvas.width = 64;
  stripeCanvas.height = 64;
  const sctx = stripeCanvas.getContext('2d')!;
  sctx.fillStyle = '#1c69d4';
  sctx.fillRect(0, 0, 22, 64);
  sctx.fillStyle = '#d92626';
  sctx.fillRect(22, 0, 21, 64);
  sctx.fillStyle = '#7bb4ff';
  sctx.fillRect(43, 0, 21, 64);
  const stripeTex = new THREE.CanvasTexture(stripeCanvas);
  stripeTex.wrapS = THREE.RepeatWrapping;
  stripeTex.wrapT = THREE.RepeatWrapping;
  stripeTex.repeat.set(1.2, 1.2);
  const edgeMat = new THREE.MeshStandardMaterial({
    map: stripeTex,
    metalness: 0.35,
    roughness: 0.32,
  });

  const geo = new THREE.ExtrudeGeometry(buildLetterShape(char), {
    depth: d,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.center();
  const mesh = new THREE.Mesh(geo, [faceMat, edgeMat]);
  mesh.scale.set(w / 1.9, h / 2.4, 1);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

export class FinaleScene implements ScenePaneHandle {
  public id = 'the-end';
  public priority = 5;
  public element: HTMLElement | null = null;
  public isBuilt = false;
  public isVisible = false;
  public progress = 0;

  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.2, 120);
  private world = new CANNON.World({ gravity: new CANNON.Vec3(0, -14, 0) });
  private letters: LetterObj[] = [];
  private rigs = new Map<CarId, CarRig>();
  private activeCarId: CarId = 'gt2';
  private carBody!: CANNON.Body;
  private raycaster = new THREE.Raycaster();
  private floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  // Car steering state + scratch vectors
  private carPos = new THREE.Vector3(-4.2, 0, 2.2);
  private carYaw = Math.PI * 0.38;
  private carSpeed = 0;
  private targetPoint = new THREE.Vector3(0.5, 0, -0.4);
  private tmpToTarget = new THREE.Vector3();
  private tmpUpVec = new THREE.Vector3();
  private physicsActive = false;
  private hasTarget = false;
  private targetRing!: THREE.Mesh;
  private trailPoints: THREE.Vector3[] = [];
  private stripeMeshes: THREE.Mesh[] = [];
  private onKnock?: (spd: number) => void;
  private lastDownCount = -1;
  private lastStackedMobile = false;

  private rebuildStripes(): void {
    const offsets = [-0.26, 0, 0.26];
    const pts = this.trailPoints;
    if (pts.length < 2) {
      for (const m of this.stripeMeshes) m.visible = false;
      return;
    }

    offsets.forEach((off, idx) => {
      const mesh = this.stripeMeshes[idx];
      if (!mesh) return;
      mesh.visible = true;
      const halfW = 0.085;
      const positions: number[] = [];
      const indices: number[] = [];

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const pPrev = pts[Math.max(0, i - 1)];
        const pNext = pts[Math.min(pts.length - 1, i + 1)];
        const dx = pNext.x - pPrev.x;
        const dz = pNext.z - pPrev.z;
        const len = Math.hypot(dx, dz) || 1;
        const nx = -dz / len;
        const nz = dx / len;
        const cx = p.x + nx * off;
        const cz = p.z + nz * off;
        const y = 0.02 + idx * 0.001;
        positions.push(cx - nx * halfW, y, cz - nz * halfW);
        positions.push(cx + nx * halfW, y, cz + nz * halfW);
        if (i < pts.length - 1) {
          const base = i * 2;
          indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      mesh.geometry.dispose();
      mesh.geometry = geo;
    });
  }

  constructor(onKnock?: (spd: number) => void) {
    this.onKnock = onKnock;
  }

  public build(ctx: EngineContext): void {
    this.scene.background = new THREE.Color('#090b10');
    this.scene.fog = new THREE.FogExp2('#090b10', 0.025);
    this.scene.environment = ctx.envMap;

    const hemi = new THREE.HemisphereLight('#c4d4f0', '#0e1218', 0.9);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight('#eef4ff', 2.2);
    key.position.set(6, 16, 12);
    key.castShadow = !ctx.isTouch;
    this.scene.add(key);

    // Ribbed dark back wall
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 18),
      new THREE.MeshStandardMaterial({ color: '#14171d', roughness: 0.65, metalness: 0.45 })
    );
    wall.position.set(0, 6.5, -7.5);
    this.scene.add(wall);

    // Glossy dark concrete floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(56, 36),
      new THREE.MeshStandardMaterial({ color: '#171b22', roughness: 0.24, metalness: 0.38 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Physics ground
    const groundBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Plane(),
      material: new CANNON.Material({ friction: 0.55, restitution: 0.2 }),
    });
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(groundBody);

    // Subtle target ring
    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.46, 28),
      new THREE.MeshBasicMaterial({ color: '#1c69d4', transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    this.targetRing.rotation.x = -Math.PI / 2;
    this.targetRing.position.set(0, 0.02, 0);
    this.targetRing.visible = false;
    this.scene.add(this.targetRing);

    // Overhead lamps illuminating each BAYLINE letter & crisp white parking box under INE (17-the-end.jpg)
    const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.3, 2.6) });
    for (let i = -3; i <= 3; i++) {
      const lx = i * 2.45;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.16), lampMat);
      bar.position.set(lx, 5.2, -1.2);
      this.scene.add(bar);
      const pl = new THREE.PointLight('#dce8ff', 6, 9, 1.8);
      pl.position.set(lx, 4.4, 0.4);
      this.scene.add(pl);
    }
    const lineMat = new THREE.MeshBasicMaterial({ color: '#c4ccd8', transparent: true, opacity: 0.65 });
    const bayOutline = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(7.2, 3.8)),
      lineMat
    );
    bayOutline.rotation.x = -Math.PI / 2;
    bayOutline.position.set(4.8, 0.015, -1.2);
    this.scene.add(bayOutline);

    // Floor 3-stripe motorsport tyre ribbon path matching 17-the-end.jpg
    const stripeColors = ['#1c69d4', '#d92626', '#6fa8ff'];
    this.stripeMeshes = stripeColors.map((col) => {
      const m = new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      this.scene.add(m);
      return m;
    });
    // Seed sweeping entry arc leading into parked starting pose (-4.2, 2.2)
    this.trailPoints = [
      new THREE.Vector3(-9.2, 0.02, 6.0),
      new THREE.Vector3(-7.4, 0.02, 5.1),
      new THREE.Vector3(-5.8, 0.02, 3.8),
      new THREE.Vector3(-4.2, 0.02, 2.2),
    ];
    this.rebuildStripes();

    // Build 7 loose 3D BAYLINE letter rigid bodies
    this.lastStackedMobile = window.innerWidth < 860;
    this.buildLetters(this.lastStackedMobile);

    // Build kinematic physics proxy for the car so collisions physically topple letters
    this.carBody = new CANNON.Body({
      mass: 0,
      type: CANNON.Body.KINEMATIC,
      shape: new CANNON.Box(new CANNON.Vec3(0.95, 0.36, 2.25)),
    });
    this.carBody.position.set(this.carPos.x, 0.38, this.carPos.z);
    this.world.addBody(this.carBody);

    // Build ONLY active striker initially; alternate cars load lazily on demand
    this.ensureCarRig(this.activeCarId);

    this.camera.position.set(0, 6.2, 16.5);
    this.camera.lookAt(0, 1.1, -0.4);
  }

  private ensureCarRig(id: CarId): CarRig {
    let rig = this.rigs.get(id);
    if (rig) return rig;
    const spec = CAR_BY_ID[id];
    const paint = getCarPaint(spec, getState().paintsByCar[id]);
    rig = createCarRig(id, paint.id, 'front', 0.92, 'light', () => {
      this.physicsActive = true;
    });
    rig.root.visible = id === this.activeCarId;
    this.scene.add(rig.root);
    this.rigs.set(id, rig);
    return rig;
  }

  private buildLetters(twoRows: boolean): void {
    for (const l of this.letters) {
      this.scene.remove(l.mesh);
      this.world.removeBody(l.body);
    }
    this.letters = [];

    const letterW = twoRows ? 1.75 : 2.1;
    const letterH = twoRows ? 2.1 : 2.65;
    const letterD = 0.68;

    LETTERS.forEach((char, i) => {
      let x = (i - 3) * 2.45;
      let z = -1.2;
      if (twoRows) {
        if (i < 3) {
          x = (i - 1) * 2.1;
          z = -2.8;
        } else {
          x = (i - 4.5) * 2.1;
          z = -0.2;
        }
      }
      const mesh = buildLetterMesh(char, letterW, letterH, letterD);
      const body = new CANNON.Body({
        mass: 4.5,
        shape: new CANNON.Box(new CANNON.Vec3(letterW * 0.5, letterH * 0.5, letterD * 0.5)),
        linearDamping: 0.16,
        angularDamping: 0.14,
      });
      body.position.set(x, letterH * 0.5 + 0.02, z);
      body.addEventListener('collide', (e: { contact: CANNON.ContactEquation }) => {
        const impact = Math.abs(e.contact.getImpactVelocityAlongNormal());
        if (impact > 1.8) this.onKnock?.(impact);
      });

      this.scene.add(mesh);
      this.world.addBody(body);
      this.letters.push({
        char,
        mesh,
        body,
        homePos: new THREE.Vector3(x, letterH * 0.5 + 0.02, z),
        fallen: false,
      });
    });

    this.lastDownCount = 0;
    setState({ lettersDown: 0 });
  }

  public standLettersUp(): void {
    this.physicsActive = true;
    for (const l of this.letters) {
      l.body.velocity.setZero();
      l.body.angularVelocity.setZero();
      l.body.position.set(l.homePos.x, l.homePos.y + 0.8, l.homePos.z);
      l.body.quaternion.setFromEuler(0, 0, 0);
      l.fallen = false;
    }
    this.trailPoints = [this.carPos.clone().setY(0.02)];
    this.rebuildStripes();
    setState({ lettersDown: 0 });
    this.lastDownCount = 0;
  }

  public drivePresetTarget(offsetX: number, offsetZ = -1.2): void {
    this.physicsActive = true;
    this.targetPoint.set(Math.max(-9.5, Math.min(9.5, offsetX)), 0, Math.max(-5.8, Math.min(6.2, offsetZ)));
    this.hasTarget = true;
    this.targetRing.position.set(this.targetPoint.x, 0.025, this.targetPoint.z);
    this.targetRing.visible = true;
  }

  public handleFloorClick(normX: number, normY: number): void {
    this.raycaster.setFromCamera(new THREE.Vector2(normX, normY), this.camera);
    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.floorPlane, hit)) {
      hit.x = Math.max(-9.5, Math.min(9.5, hit.x));
      hit.z = Math.max(-5.8, Math.min(6.2, hit.z));
      this.targetPoint.copy(hit);
      this.hasTarget = true;
      this.targetRing.position.set(hit.x, 0.025, hit.z);
      this.targetRing.visible = true;
    }
  }

  public update(dt: number, _progress: number, _rect: DOMRect, ctx: EngineContext): void {
    const s = getState();
    if (s.finaleCarId !== this.activeCarId) {
      this.activeCarId = s.finaleCarId;
      this.ensureCarRig(this.activeCarId);
      this.physicsActive = true;
      for (const [id, rig] of this.rigs) {
        rig.root.visible = id === this.activeCarId;
      }
    }

    const car = CAR_BY_ID[this.activeCarId];
    const paint = getCarPaint(car, s.paintsByCar[this.activeCarId]);
    const rig = this.rigs.get(this.activeCarId);
    if (rig) {
      rig.accentMat.color.set(paint.lightHex);
      setMaterialTargetPaint(rig.materials, paint, paint.lightHex);
      setMaterialHeadlights(rig.materials, s.headlightsOn);
      stepCarMaterials(rig.materials, dt);
    }

    // Car-like steering controller scaled by real 0-100 acceleration time!
    let steerAngle = 0;
    if (this.hasTarget && !ctx.reducedMotion) {
      this.physicsActive = true;
      const toTarget = this.tmpToTarget.subVectors(this.targetPoint, this.carPos);
      const dist = Math.hypot(toTarget.x, toTarget.z);
      if (dist > 0.45) {
        const desiredYaw = Math.atan2(toTarget.x, toTarget.z);
        let diff = desiredYaw - this.carYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        const reversing = Math.abs(diff) > Math.PI * 0.62;
        const accel = (27.77 / Math.max(1.8, car.zeroToHundredSec)) * 0.85;
        const maxSpd = 12.5 - (car.zeroToHundredSec - 2.3) * 1.4;

        if (reversing) {
          this.carSpeed = Math.max(-4.5, this.carSpeed - accel * 0.55 * dt);
          steerAngle = Math.max(-0.5, Math.min(0.5, diff > 0 ? -(Math.PI - diff) : Math.PI + diff));
          this.carYaw += steerAngle * this.carSpeed * 0.35 * dt;
        } else {
          const brakeDist = Math.max(1.2, (this.carSpeed * this.carSpeed) / 16);
          if (dist < brakeDist) {
            this.carSpeed *= Math.pow(0.08, dt);
          } else {
            this.carSpeed = Math.min(maxSpd, this.carSpeed + accel * dt);
          }
          steerAngle = Math.max(-0.55, Math.min(0.55, diff * 1.8));
          this.carYaw += steerAngle * Math.min(1, Math.abs(this.carSpeed) * 0.25) * 2.2 * dt;
        }

        this.carPos.x += Math.sin(this.carYaw) * this.carSpeed * dt;
        this.carPos.z += Math.cos(this.carYaw) * this.carSpeed * dt;
        this.carPos.x = Math.max(-10, Math.min(10, this.carPos.x));
        this.carPos.z = Math.max(-6, Math.min(6.5, this.carPos.z));

        // Append tri-stripe motorsport ribbon point
        if (Math.abs(this.carSpeed) > 0.6) {
          const last = this.trailPoints[this.trailPoints.length - 1];
          if (!last || last.distanceTo(this.carPos) > 0.24) {
            this.trailPoints.push(new THREE.Vector3(this.carPos.x, 0.02, this.carPos.z));
            if (this.trailPoints.length > 140) this.trailPoints.shift();
            this.rebuildStripes();
          }
        }
      } else {
        this.carSpeed *= Math.pow(0.02, dt);
        this.hasTarget = false;
        this.targetRing.visible = false;
      }
    }

    // Update Three rig + kinematic cannon body
    if (rig) {
      rig.root.position.copy(this.carPos);
      rig.root.rotation.y = this.carYaw;
      rig.setWheelsRoll(this.carSpeed * 2.5, steerAngle);
    }
    this.carBody.position.set(this.carPos.x, 0.38, this.carPos.z);
    this.carBody.quaternion.setFromEuler(0, this.carYaw, 0);

    // Step rigid body simulation only while car or any letter is still in motion
    let anyMoving = Math.abs(this.carSpeed) > 0.04 || this.hasTarget;
    for (let i = 0; !anyMoving && i < this.letters.length; i++) {
      const lv = this.letters[i].body.velocity;
      const av = this.letters[i].body.angularVelocity;
      if (lv.lengthSquared() > 0.0025 || av.lengthSquared() > 0.0025) anyMoving = true;
    }
    if (anyMoving || this.physicsActive) {
      this.world.step(1 / 60, dt, 3);
      ctx.renderer.shadowMap.needsUpdate = true;
      if (!anyMoving) this.physicsActive = false;
    }

    // Sync letters & count knocked-down / displaced letters
    let downCount = 0;
    const upVec = this.tmpUpVec;
    for (const l of this.letters) {
      l.mesh.position.set(l.body.position.x, l.body.position.y, l.body.position.z);
      l.mesh.quaternion.set(
        l.body.quaternion.x,
        l.body.quaternion.y,
        l.body.quaternion.z,
        l.body.quaternion.w
      );
      upVec.set(0, 1, 0).applyQuaternion(l.mesh.quaternion);
      const movedDist = Math.hypot(l.body.position.x - l.homePos.x, l.body.position.z - l.homePos.z);
      const isDown = upVec.y < 0.85 || l.body.position.y < 0.82 || movedDist > 1.35;
      l.fallen = isDown;
      if (isDown) downCount += 1;
    }

    if (downCount !== this.lastDownCount) {
      this.lastDownCount = downCount;
      setState({ lettersDown: downCount });
    }
  }

  public render(renderer: THREE.WebGLRenderer, width: number, height: number): void {
    const aspect = width / Math.max(1, height);
    if (Math.abs(this.camera.aspect - aspect) > 0.005) {
      this.camera.aspect = aspect;
      this.camera.position.z = aspect < 1 ? 21 : 16.5;
      this.camera.updateProjectionMatrix();
    }
    renderer.render(this.scene, this.camera);
  }

  public getPrewarmTarget() {
    return { scene: this.scene, camera: this.camera };
  }

  public dispose(): void {
    for (const r of this.rigs.values()) r.dispose();
  }
}
