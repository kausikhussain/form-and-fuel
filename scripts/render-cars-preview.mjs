import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const CARS_DIR = path.resolve(ROOT, 'Cars');
const SHOT_DIR = path.resolve('C:\\Users\\kausi\\.gemini\\antigravity\\brain\\e372d07a-b748-4d03-b262-c3f6bbed303d\\scratch\\car-renders');
fs.mkdirSync(SHOT_DIR, { recursive: true });
const THREE_DIR = path.resolve(ROOT, 'node_modules/three');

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
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(1280, 480);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setScissorTest(true);

const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const loader = new GLTFLoader();

window.inspectModel = async (fileUrl) => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#141922');
  scene.environment = envTex;

  scene.add(new THREE.HemisphereLight('#ffffff', '#1b2230', 1.25));
  const key = new THREE.DirectionalLight('#fff8ef', 2.4);
  key.position.set(5, 8, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#a8c8ff', 1.4);
  rim.position.set(-6, 5, -6);
  scene.add(rim);

  const gltf = await loader.loadAsync(fileUrl);
  const model = gltf.scene;

  const rawBox = new THREE.Box3().setFromObject(model);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);

  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
  const scale = 4.6 / maxDim;
  model.scale.setScalar(scale);
  model.updateMatrixWorld(true);

  const box2 = new THREE.Box3().setFromObject(model);
  const size2 = new THREE.Vector3();
  const center2 = new THREE.Vector3();
  box2.getSize(size2);
  box2.getCenter(center2);

  model.position.set(-center2.x, -box2.min.y, -center2.z);
  scene.add(model);
  scene.add(new THREE.GridHelper(8, 8, '#3b82f6', '#2a3240'));

  let verts = 0, tris = 0, meshes = 0;
  model.traverse((o) => {
    if (o.isMesh && o.geometry) {
      meshes++;
      const pos = o.geometry.attributes.position;
      if (pos) verts += pos.count;
      tris += o.geometry.index ? o.geometry.index.count / 3 : (pos ? pos.count / 3 : 0);
    }
  });

  const cams = [
    { pos: [3.7, 1.75, 4.1], look: [0, 0.55, 0], x: 0, w: 426 },
    { pos: [5.0, 0.85, 0], look: [0, 0.55, 0], x: 426, w: 427 },
    { pos: [0, 5.8, 0.01], look: [0, 0, 0], x: 853, w: 427 },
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
    rawSize: [Number(rawSize.x.toFixed(3)), Number(rawSize.y.toFixed(3)), Number(rawSize.z.toFixed(3))],
    normSize: [Number(size2.x.toFixed(3)), Number(size2.y.toFixed(3)), Number(size2.z.toFixed(3))],
    meshes,
    verts,
    tris: Math.round(tris),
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
  let fp = null;
  if (url.startsWith('/three/')) {
    fp = path.join(THREE_DIR, url.slice('/three/'.length));
  } else if (url.startsWith('/cars/')) {
    fp = path.join(CARS_DIR, decodeURIComponent(url.slice('/cars/'.length)));
  }
  if (!fp || !fs.existsSync(fp)) {
    res.writeHead(404);
    res.end('404');
    return;
  }
  const ext = path.extname(fp);
  const mime = ext === '.js' ? 'application/javascript' : ext === '.glb' ? 'model/gltf-binary' : 'application/octet-stream';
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

const files = fs.readdirSync(CARS_DIR).filter((f) => f.endsWith('.glb')).sort();
const summary = [];
for (const f of files) {
  const info = await page.evaluate((u) => window.inspectModel(u), `/cars/${encodeURIComponent(f)}`);
  const outPng = path.join(SHOT_DIR, `${f}.png`);
  await page.screenshot({ path: outPng });
  summary.push({ file: f, ...info });
  console.log(f, JSON.stringify(info));
}

fs.writeFileSync(path.join(SHOT_DIR, 'render-summary.json'), JSON.stringify(summary, null, 2));
await browser.close();
server.close();
