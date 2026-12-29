import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const PUB_DIR = path.resolve(ROOT, 'public');
const THREE_DIR = path.resolve(ROOT, 'node_modules/three');
const SHOT_DIR = path.resolve('C:\\Users\\kausi\\.gemini\\antigravity\\brain\\e372d07a-b748-4d03-b262-c3f6bbed303d\\scratch\\opt-renders');
fs.mkdirSync(SHOT_DIR, { recursive: true });

const MODELS = [
  { file: 'ferrari-sf90-stradale.glb', testColor: '#c8191e' },
  { file: 'porsche-911-carrera-s-cabriolet-992.glb', testColor: '#1462c9' },
  { file: 'lamborghini-revuelto.glb', testColor: '#4db818' },
  { file: 'bmw-i8-coupe.glb', testColor: '#e9ecef' },
  { file: 'bmw-m2-g87.glb', testColor: '#0d6e9c' },
  { file: 'maserati-mc20.glb', testColor: '#9dc810' },
  { file: 'bugatti-chiron-sport.glb', testColor: '#1458c7' },
];

const HTML = `<!doctype html>
<html>
<head><meta charset="utf-8"><style>body{margin:0;background:#11151d;overflow:hidden}</style></head>
<body>
<canvas id="c" width="1280" height="480"></canvas>
<script type="importmap">
{
  "imports": {
    "three": "/three/build/three.module.js",
    "three/addons/": "/three/examples/jsm/"
  }
}
</script>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(1280, 480);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setScissorTest(true);

const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const draco = new DRACOLoader();
draco.setDecoderPath('/draco/');
const loader = new GLTFLoader();
loader.setDRACOLoader(draco);

window.inspectOptimized = async (url, paintHex) => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#131720');
  scene.environment = envTex;

  scene.add(new THREE.HemisphereLight('#ffffff', '#1b2230', 1.3));
  const key = new THREE.DirectionalLight('#fff8ef', 2.4);
  key.position.set(5, 8, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#a8c8ff', 1.3);
  rim.position.set(-6, 5, -6);
  scene.add(rim);

  const gltf = await loader.loadAsync(url);
  const model = gltf.scene;

  let paintHits = 0;
  let headHits = 0;
  let tailHits = 0;
  let glassHits = 0;

  model.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m, idx) => {
      const n = m.name || '';
      if (n.endsWith('__paint')) {
        paintHits++;
        const nextMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(paintHex),
          metalness: 0.35,
          roughness: 0.22,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1.4,
        });
        if (Array.isArray(o.material)) o.material[idx] = nextMat;
        else o.material = nextMat;
      } else if (n.endsWith('__lamp_front')) {
        headHits++;
        m.emissive = new THREE.Color('#e8f2ff');
        m.emissiveIntensity = 2.6;
      } else if (n.endsWith('__lamp_rear')) {
        tailHits++;
        m.emissive = new THREE.Color('#ff2218');
        m.emissiveIntensity = 2.2;
      } else if (n.endsWith('__glass')) {
        glassHits++;
        m.envMapIntensity = 1.5;
      }
    });
  });

  scene.add(model);
  scene.add(new THREE.GridHelper(8, 8, '#3b82f6', '#2a3240'));

  // Place arrow pointing +Z so we verify EVERY car faces +Z forward!
  const arrow = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0.05, 0), 3.1, 0x22c55e, 0.35, 0.2);
  scene.add(arrow);

  const box = new THREE.Box3().setFromObject(model);
  const sz = new THREE.Vector3();
  const ctr = new THREE.Vector3();
  box.getSize(sz);
  box.getCenter(ctr);

  const cams = [
    { pos: [3.6, 1.7, 4.1], look: [0, 0.55, 0], x: 0, w: 426 },
    { pos: [5.0, 0.85, 0], look: [0, 0.55, 0], x: 426, w: 427 },
    { pos: [0, 6.2, 0.01], look: [0, 0, 0], x: 853, w: 427 },
  ];

  renderer.setViewport(0, 0, 1280, 480);
  renderer.setScissor(0, 0, 1280, 480);
  renderer.clear();

  for (const c of cams) {
    const cam = new THREE.PerspectiveCamera(35, c.w / 480, 0.05, 100);
    cam.position.set(...c.pos);
    cam.lookAt(...c.look);
    renderer.setViewport(c.x, 0, c.w, 480);
    renderer.setScissor(c.x, 0, c.w, 480);
    renderer.render(scene, cam);
  }

  return {
    boundsSize: [Number(sz.x.toFixed(3)), Number(sz.y.toFixed(3)), Number(sz.z.toFixed(3))],
    minY: Number(box.min.y.toFixed(3)),
    paintHits,
    headHits,
    tailHits,
    glassHits,
  };
};
window.__ready = true;
</script>
</body>
</html>`;

const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(HTML);
    return;
  }
  let fp = url.startsWith('/three/')
    ? path.join(THREE_DIR, url.slice('/three/'.length))
    : path.join(PUB_DIR, url);
  if (!fs.existsSync(fp)) {
    res.writeHead(404);
    res.end('404 ' + url);
    return;
  }
  const ext = path.extname(fp);
  const mime =
    ext === '.js' ? 'application/javascript' :
    ext === '.wasm' ? 'application/wasm' :
    ext === '.glb' ? 'model/gltf-binary' : 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': mime });
  fs.createReadStream(fp).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 480 } });
await page.goto(baseUrl);
await page.waitForFunction(() => window.__ready);

for (const m of MODELS) {
  const res = await page.evaluate(
    ([u, col]) => window.inspectOptimized(u, col),
    [`/models/${m.file}`, m.testColor]
  );
  await page.screenshot({ path: path.join(SHOT_DIR, `${m.file}.png`) });
  console.log(m.file, JSON.stringify(res));
}

await browser.close();
server.close();
