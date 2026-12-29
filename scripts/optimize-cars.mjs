import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import draco3d from 'draco3dgltf';
import { MeshoptSimplifier } from 'meshoptimizer';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, draco, flatten, getBounds, join, prune, simplify, textureCompress, weld } from '@gltf-transform/functions';

await MeshoptSimplifier.ready;
const dracoEncoder = await draco3d.createEncoderModule();
const dracoDecoder = await draco3d.createDecoderModule();

const OUT_DIR = path.resolve('public/models');
fs.mkdirSync(OUT_DIR, { recursive: true });

/**
 * 7 exact vehicles mapped cleanly from E:\BAYLINE\bayline-showcase\Cars.
 * Preserves Cars/ originals 100% untouched.
 */
const PIPELINE = [
  {
    id: 'sf90',
    source: 'ferrari_sf90_stradale.glb',
    outFull: 'ferrari-sf90-stradale.glb',
    outLight: 'ferrari-sf90-stradale-light.glb',
    outFar: 'ferrari-sf90-stradale-far.glb',
    targetLengthM: 4.71,
    rotYDeg: 0,
    paintMaterials: ['material'],
    headlampMaterials: ['Stradale.040', 'Stradale.044'],
    taillampMaterials: ['Stradale.046'],
    glassMaterials: ['Stradale.038', 'Stradale.043', 'Stradale.045'],
    fullSimplify: 0.34,
    lightSimplify: 0.055,
    farSimplify: 0.025,
    lightError: 0.011,
    farError: 0.022,
    weldHeavyTrimFar: true,
    fullMaxTex: 1024,
    lightMaxTex: 512,
  },
  {
    id: '911',
    source: '2019_porsche_911_carrera_s_cabriolet_992.glb',
    outFull: 'porsche-911-carrera-s-cabriolet-992.glb',
    outLight: 'porsche-911-carrera-s-cabriolet-992-light.glb',
    outFar: 'porsche-911-carrera-s-cabriolet-992-far.glb',
    targetLengthM: 4.519,
    rotYDeg: 0,
    paintMaterials: ['SMI_1228010001_002'],
    headlampMaterials: ['SMI_Light1'],
    taillampMaterials: [],
    glassMaterials: ['SMI_Glass1', 'SMI_Glass_Light1', 'SMI_Glass_006'],
    fullSimplify: 0.65,
    lightSimplify: 0.14,
    farSimplify: 0.11,
    farError: 0.007,
    fullMaxTex: 1024,
    lightMaxTex: 512,
  },
  {
    id: 'revuelto',
    source: 'lamborghini_revuelto.glb',
    outFull: 'lamborghini-revuelto.glb',
    outLight: 'lamborghini-revuelto-light.glb',
    outFar: 'lamborghini-revuelto-far.glb',
    targetLengthM: 4.947,
    rotYDeg: 90,
    paintMaterials: ['MAT_CarpaintMain'],
    headlampMaterials: ['Light'],
    taillampMaterials: [],
    glassMaterials: ['Vetro'],
    fullSimplify: 0.42,
    lightSimplify: 0.11,
    farSimplify: 0.036,
    lightError: 0.025,
    farError: 0.028,
    weldHeavyTrimLight: true,
    weldHeavyTrimFar: true,
    fullMaxTex: 1024,
    lightMaxTex: 512,
  },
  {
    id: 'i8',
    source: 'bmw_i8_improved.glb',
    outFull: 'bmw-i8-coupe.glb',
    outLight: 'bmw-i8-coupe-light.glb',
    outFar: 'bmw-i8-coupe-far.glb',
    targetLengthM: 4.689,
    rotYDeg: 0,
    paintMaterials: ['Material.001'],
    headlampMaterials: ['Material.012'],
    taillampMaterials: ['realight', 'Material.009', 'Material.015'],
    glassMaterials: ['Material.006', 'Material.005'],
    fullSimplify: 1.0,
    lightSimplify: 1.0,
    farSimplify: 0.55,
    farError: 0.02,
    fullMaxTex: 1024,
    lightMaxTex: 512,
  },
  {
    id: 'm2',
    source: '2023_vorsteiner_bmw_g87_m2_project.glb',
    outFull: 'bmw-m2-g87.glb',
    outLight: 'bmw-m2-g87-light.glb',
    outFar: 'bmw-m2-g87-far.glb',
    targetLengthM: 4.58,
    rotYDeg: 0,
    paintMaterials: ['vorsBMW_M2G87TNR2_2023PaintTNR_Material_004'],
    headlampMaterials: ['BaseBMW_M2CoupeG87Reward_2023LightA_Material1'],
    taillampMaterials: [],
    glassMaterials: ['vorsBMW_M2G87TNR2_2023Window_Material1', 'Light_Glass', 'glass_red'],
    fullSimplify: 0.72,
    lightSimplify: 0.2,
    farSimplify: 0.075,
    farError: 0.025,
    fullMaxTex: 1024,
    lightMaxTex: 512,
    skinned: true,
  },
  {
    id: 'gt2',
    source: '2021_maserati_mc20.glb',
    outFull: 'maserati-mc20.glb',
    outLight: 'maserati-mc20-light.glb',
    outFar: 'maserati-mc20-far.glb',
    targetLengthM: 4.669,
    rotYDeg: 0,
    paintMaterials: ['Maserati_MC20_2021Paint_Material'],
    headlampMaterials: ['Maserati_MC20_2021LightA_Material'],
    taillampMaterials: [],
    glassMaterials: ['Maserati_MC20_2021Window_Material', 'Maserati_MC20_2021LightEmissiveA_Material', 'RED_GLASS'],
    fullSimplify: 0.72,
    lightSimplify: 0.18,
    farSimplify: 0.075,
    farError: 0.025,
    fullMaxTex: 1024,
    lightMaxTex: 512,
  },
  {
    id: 'chiron',
    source: '2020_bugatti_chiron_sport.glb',
    outFull: 'bugatti-chiron-sport.glb',
    outLight: 'bugatti-chiron-sport-light.glb',
    outFar: 'bugatti-chiron-sport-far.glb',
    targetLengthM: 4.544,
    rotYDeg: 90,
    paintMaterials: ['body.001'],
    headlampMaterials: ['lights.001'],
    taillampMaterials: ['r_lights.001'],
    glassMaterials: ['glass.001', 'd_glass.001', 'r_glass.001'],
    fullSimplify: 0.18,
    lightSimplify: 0.036,
    farSimplify: 0.015,
    lightError: 0.025,
    farError: 0.028,
    weldHeavyTrimLight: true,
    weldHeavyTrimFar: true,
    lightWeldTolerance: 0.0009,
    fullMaxTex: 1024,
    lightMaxTex: 512,
  },
];

function createIO() {
  return new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'draco3d.encoder': dracoEncoder,
      'draco3d.decoder': dracoDecoder,
    });
}

function countDocTris(doc) {
  let tris = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices();
      const pos = prim.getAttribute('POSITION');
      tris += idx ? idx.getCount() / 3 : pos ? pos.getCount() / 3 : 0;
    }
  }
  return Math.round(tris);
}

function tagSemanticMaterials(doc, cfg) {
  const paintSet = new Set(cfg.paintMaterials);
  const headSet = new Set(cfg.headlampMaterials);
  const tailSet = new Set(cfg.taillampMaterials);
  const glassSet = new Set(cfg.glassMaterials);

  for (const mat of doc.getRoot().listMaterials()) {
    const orig = mat.getName() || 'mat';
    if (paintSet.has(orig)) {
      mat.setName(`${orig}__paint`);
    } else if (headSet.has(orig)) {
      mat.setName(`${orig}__lamp_front`);
    } else if (tailSet.has(orig)) {
      mat.setName(`${orig}__lamp_rear`);
    } else if (glassSet.has(orig)) {
      mat.setName(`${orig}__glass`);
    }
  }
}

function normalizeOrientationAndScale(doc, targetLengthM, rotYDeg) {
  const scene = doc.getRoot().listScenes()[0];
  if (!scene) return;

  const wrapper = doc.createNode('BAYLINE_ROOT');
  const existingChildren = [...scene.listChildren()];
  for (const ch of existingChildren) {
    wrapper.addChild(ch);
  }
  scene.addChild(wrapper);

  if (rotYDeg !== 0) {
    const rad = (rotYDeg * Math.PI) / 180;
    const half = rad * 0.5;
    wrapper.setRotation([0, Math.sin(half), 0, Math.cos(half)]);
  }

  const b1 = getBounds(scene);
  const sizeX = b1.max[0] - b1.min[0];
  const sizeZ = b1.max[2] - b1.min[2];
  const currentLen = Math.max(sizeZ, sizeX * 0.1, 1e-6);
  const scale = targetLengthM / sizeZ;

  wrapper.setScale([scale, scale, scale]);

  const b2 = getBounds(scene);
  const cx = (b2.min[0] + b2.max[0]) * 0.5;
  const cyMin = b2.min[1];
  const cz = (b2.min[2] + b2.max[2]) * 0.5;

  wrapper.setTranslation([-cx, -cyMin, -cz]);
}

async function bakeAverageBaseColorsAndStripTextures(doc) {
  for (const mat of doc.getRoot().listMaterials()) {
    const tex = mat.getBaseColorTexture();
    if (tex && tex.getImage()) {
      try {
        const raw = await sharp(Buffer.from(tex.getImage()))
          .resize(1, 1)
          .removeAlpha()
          .raw()
          .toBuffer();
        const cur = mat.getBaseColorFactor();
        mat.setBaseColorFactor([
          (cur[0] * raw[0]) / 255,
          (cur[1] * raw[1]) / 255,
          (cur[2] * raw[2]) / 255,
          cur[3],
        ]);
      } catch {}
    }
    const mrTex = mat.getMetallicRoughnessTexture();
    if (mrTex && mrTex.getImage()) {
      try {
        const mr = await sharp(Buffer.from(mrTex.getImage()))
          .resize(1, 1)
          .removeAlpha()
          .raw()
          .toBuffer();
        // glTF spec: green = roughness, blue = metalness
        mat.setRoughnessFactor(Math.max(0.12, mat.getRoughnessFactor() * (mr[1] / 255)));
        mat.setMetallicFactor(Math.min(0.95, mat.getMetallicFactor() * (mr[2] / 255)));
      } catch {}
    }
    mat.setBaseColorTexture(null);
    mat.setNormalTexture(null);
    mat.setMetallicRoughnessTexture(null);
    mat.setOcclusionTexture(null);
    mat.setEmissiveTexture(null);
  }
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      prim.setAttribute('TEXCOORD_0', null);
      prim.setAttribute('TEXCOORD_1', null);
      prim.setAttribute('TANGENT', null);
    }
  }
}

async function processTier(cfg, tier) {
  const io = createIO();
  const srcPath = path.resolve('Cars', cfg.source);
  const doc = await io.read(srcPath);

  const rawTris = countDocTris(doc);
  tagSemanticMaterials(doc, cfg);
  normalizeOrientationAndScale(doc, cfg.targetLengthM, cfg.rotYDeg);

  const ratio = tier === 'full' ? cfg.fullSimplify : tier === 'light' ? cfg.lightSimplify : cfg.farSimplify;
  const maxTex = tier === 'full' ? cfg.fullMaxTex : cfg.lightMaxTex;
  const outName = tier === 'full' ? cfg.outFull : tier === 'light' ? cfg.outLight : cfg.outFar;
  const outPath = path.join(OUT_DIR, outName);

  if (tier === 'far') {
    await bakeAverageBaseColorsAndStripTextures(doc);
  }

  await doc.transform(prune(), dedup(), flatten(), join({ keepNamed: false }), dedup());

  const weldHeavy = (tier === 'light' && cfg.weldHeavyTrimLight) || (tier === 'far' && (cfg.weldHeavyTrimFar || cfg.weldHeavyTrimLight));
  if (weldHeavy || (tier === 'far' && !cfg.skinned)) {
    // Allow high-poly tire tread/matte trim meshes split by flat normals to weld & simplify cleanly,
    // while keeping body paint, glass, and lamp normals completely untouched (for light/full) or above threshold.
    for (const mesh of doc.getRoot().listMeshes()) {
      for (const prim of mesh.listPrimitives()) {
        const matName = prim.getMaterial()?.getName() || '';
        const idx = prim.getIndices();
        const pos = prim.getAttribute('POSITION');
        const tris = (idx ? idx.getCount() : pos ? pos.getCount() : 0) / 3;
        if (!/__(paint|glass|lamp_front|lamp_rear)$/.test(matName) && tris > (tier === 'far' ? 6000 : 20000)) {
          prim.setAttribute('NORMAL', null);
        }
      }
    }
  }

  const transforms = [];

  if (ratio < 0.99 && !cfg.skinned) {
    const tol = tier === 'full' ? 0.00005 : tier === 'far' ? 0.00055 : (cfg.lightWeldTolerance ?? 0.00045);
    const err = tier === 'full' ? 0.0005 : tier === 'far' ? (cfg.farError ?? 0.025) : (cfg.lightError ?? 0.006);
    transforms.push(
      weld({ tolerance: tol }),
      simplify({
        simplifier: MeshoptSimplifier,
        ratio,
        error: err,
      })
    );
  } else if (ratio < 0.99 && cfg.skinned) {
    transforms.push(
      simplify({
        simplifier: MeshoptSimplifier,
        ratio,
        error: tier === 'full' ? 0.001 : tier === 'far' ? (cfg.farError ?? 0.025) : 0.006,
      })
    );
  }

  if (tier !== 'far' && doc.getRoot().listTextures().length > 0) {
    transforms.push(
      textureCompress({
        encoder: sharp,
        targetFormat: 'webp',
        resize: [maxTex, maxTex],
        quality: tier === 'full' ? 88 : 78,
      })
    );
  }

  if (transforms.length > 0) {
    await doc.transform(...transforms);
  }

  if (weldHeavy || (tier === 'far' && !cfg.skinned)) {
    // Recompute indexed smooth vertex normals in-place without un-sharing vertices so Draco stays compact.
    for (const mesh of doc.getRoot().listMeshes()) {
      for (const prim of mesh.listPrimitives()) {
        if (prim.getAttribute('NORMAL')) continue;
        const pos = prim.getAttribute('POSITION');
        const idx = prim.getIndices();
        if (!pos || !idx) continue;
        const vCount = pos.getCount();
        const posArr = pos.getArray();
        const idxArr = idx.getArray();
        const normArr = new Float32Array(vCount * 3);
        for (let i = 0; i < idxArr.length; i += 3) {
          const a = idxArr[i] * 3;
          const b = idxArr[i + 1] * 3;
          const c = idxArr[i + 2] * 3;
          const abx = posArr[b] - posArr[a];
          const aby = posArr[b + 1] - posArr[a + 1];
          const abz = posArr[b + 2] - posArr[a + 2];
          const acx = posArr[c] - posArr[a];
          const acy = posArr[c + 1] - posArr[a + 1];
          const acz = posArr[c + 2] - posArr[a + 2];
          const nx = aby * acz - abz * acy;
          const ny = abz * acx - abx * acz;
          const nz = abx * acy - aby * acx;
          normArr[a] += nx; normArr[a + 1] += ny; normArr[a + 2] += nz;
          normArr[b] += nx; normArr[b + 1] += ny; normArr[b + 2] += nz;
          normArr[c] += nx; normArr[c + 1] += ny; normArr[c + 2] += nz;
        }
        for (let i = 0; i < normArr.length; i += 3) {
          const len = Math.hypot(normArr[i], normArr[i + 1], normArr[i + 2]) || 1;
          normArr[i] /= len; normArr[i + 1] /= len; normArr[i + 2] /= len;
        }
        const nAcc = doc.createAccessor().setType('VEC3').setArray(normArr).setBuffer(pos.getBuffer());
        prim.setAttribute('NORMAL', nAcc);
      }
    }
  }

  await doc.transform(
    dedup(),
    prune(),
    draco({
      method: 'edgebreaker',
      encodeSpeed: 5,
      decodeSpeed: 6,
    })
  );
  await io.write(outPath, doc);

  const outBytes = fs.statSync(outPath).size;
  const outTris = countDocTris(doc);
  const bFinal = getBounds(doc.getRoot().listScenes()[0]);
  const finalSize = [
    Number((bFinal.max[0] - bFinal.min[0]).toFixed(3)),
    Number((bFinal.max[1] - bFinal.min[1]).toFixed(3)),
    Number((bFinal.max[2] - bFinal.min[2]).toFixed(3)),
  ];

  return {
    id: cfg.id,
    tier,
    source: cfg.source,
    sourceBytes: fs.statSync(srcPath).size,
    output: `/models/${outName}`,
    outBytes,
    outMB: Number((outBytes / (1024 * 1024)).toFixed(2)),
    rawTris,
    outTris,
    finalBoundsM: finalSize,
    textures: doc.getRoot().listTextures().length,
  };
}

const report = [];
for (const cfg of PIPELINE) {
  for (const tier of ['full', 'light', 'far']) {
    const res = await processTier(cfg, tier);
    report.push(res);
    console.log(
      `[OK] ${res.id.padEnd(8)} (${tier.padEnd(5)}) ${res.output.padEnd(46)} ${String(res.outMB).padStart(5)} MB | ${String(res.outTris).padStart(7)} tris (from ${res.rawTris}) | bounds=${JSON.stringify(res.finalBoundsM)}`
    );
  }
}

fs.writeFileSync(path.join(OUT_DIR, 'optimization-report.json'), JSON.stringify(report, null, 2));
